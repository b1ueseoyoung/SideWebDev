import "server-only";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { customAlphabet } from "nanoid";
import { isMode, isScoreList } from "./questions";
import type { ResponseRecord, RoomRecord } from "./types";

// 헷갈리는 0 O 1 l I 를 뺀 57자
const newShortCode = customAlphabet("23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz", 7);
export const SHORT_CODE_PATTERN = /^[A-Za-z0-9]{6,12}$/;
const CODE_ATTEMPTS = 5;

export type NewRoom = Omit<RoomRecord, "id" | "shortCode" | "createdAt">;
export type NewResponse = Pick<
  ResponseRecord,
  "roomId" | "voterHash" | "scores" | "realityId" | "testimonyIds" | "note"
>;

export class DuplicateVoteError extends Error {
  constructor() {
    super("이미 참여한 방입니다");
    this.name = "DuplicateVoteError";
  }
}

export interface MirrorStore {
  readonly kind: "supabase" | "memory";
  createRoom(room: NewRoom): Promise<RoomRecord>;
  findRoom(shortCode: string): Promise<RoomRecord | null>;
  hasVoted(roomId: string, voterHash: string): Promise<boolean>;
  countResponses(roomId: string): Promise<number>;
  /** 최신순 */
  listResponses(roomId: string): Promise<ResponseRecord[]>;
  /** 같은 방에 같은 voterHash 가 있으면 DuplicateVoteError */
  addResponse(response: NewResponse): Promise<ResponseRecord>;
  /** 그 방의 응답이 아니면 null */
  setHidden(roomId: string, responseId: string, isHidden: boolean): Promise<{ id: string; isHidden: boolean } | null>;
}

/* ───────── 메모리 ───────── */

interface MemoryState {
  rooms: Map<string, RoomRecord>;
  responses: Map<string, ResponseRecord[]>;
}

export class MemoryMirrorStore implements MirrorStore {
  readonly kind = "memory";
  constructor(private readonly state: MemoryState = { rooms: new Map(), responses: new Map() }) {}

  async createRoom(room: NewRoom): Promise<RoomRecord> {
    let shortCode = newShortCode();
    while (this.state.rooms.has(shortCode)) shortCode = newShortCode();
    const record: RoomRecord = { ...structuredClone(room), id: randomUUID(), shortCode, createdAt: new Date().toISOString() };
    this.state.rooms.set(shortCode, record);
    this.state.responses.set(record.id, []);
    return structuredClone(record);
  }

  async findRoom(shortCode: string) {
    return structuredClone(this.state.rooms.get(shortCode) ?? null);
  }

  private of(roomId: string) {
    return this.state.responses.get(roomId) ?? [];
  }

  async hasVoted(roomId: string, voterHash: string) {
    return this.of(roomId).some((r) => r.voterHash === voterHash);
  }

  async countResponses(roomId: string) {
    return this.of(roomId).length;
  }

  async listResponses(roomId: string) {
    return structuredClone(this.of(roomId)).reverse();
  }

  async addResponse(response: NewResponse) {
    const list = this.state.responses.get(response.roomId);
    if (!list) throw new Error("방이 없습니다");
    if (list.some((r) => r.voterHash === response.voterHash)) throw new DuplicateVoteError();
    const record: ResponseRecord = {
      ...structuredClone(response),
      id: randomUUID(),
      isHidden: false,
      createdAt: new Date().toISOString(),
    };
    list.push(record);
    return structuredClone(record);
  }

  async setHidden(roomId: string, responseId: string, isHidden: boolean) {
    const found = this.of(roomId).find((r) => r.id === responseId);
    if (!found) return null;
    found.isHidden = isHidden;
    return { id: found.id, isHidden };
  }
}

/* ───────── Supabase ───────── */

type Row = Record<string, unknown>;
const UNIQUE_VIOLATION = "23505";
const PAGE_SIZE = 1000; // PostgREST 가 한 번에 주는 최대 행 수
const RESPONSE_COLUMNS = "id, room_id, voter_hash, scores, reality_id, testimony_ids, note, is_hidden, created_at";

function toRoom(row: Row): RoomRecord {
  if (!isMode(row.mode) || !isScoreList(row.self_scores)) throw new Error("mirror_rooms 행의 모양이 맞지 않습니다");
  return {
    id: String(row.id),
    shortCode: String(row.short_code),
    ownerTokenHash: String(row.owner_token_hash),
    nickname: String(row.nickname),
    mode: row.mode,
    pursuitId: String(row.pursuit_id),
    selfScores: row.self_scores,
    unlockThreshold: Number(row.unlock_threshold),
    createdAt: String(row.created_at),
  };
}

function toResponse(row: Row): ResponseRecord {
  if (!isScoreList(row.scores)) throw new Error("mirror_responses 행의 모양이 맞지 않습니다");
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    voterHash: String(row.voter_hash),
    scores: row.scores,
    realityId: String(row.reality_id),
    testimonyIds: Array.isArray(row.testimony_ids) ? row.testimony_ids.map(String) : [],
    note: typeof row.note === "string" ? row.note : null,
    isHidden: row.is_hidden === true,
    createdAt: String(row.created_at),
  };
}

const dbError = (action: string, error: { code?: string; message: string }) =>
  new Error(`[mirror] Supabase ${action} 실패 (${error.code ?? "?"}): ${error.message}`);

export class SupabaseMirrorStore implements MirrorStore {
  readonly kind = "supabase";
  constructor(private readonly db: SupabaseClient) {}

  static connect(url: string, serviceRoleKey: string, fetchImpl?: typeof fetch) {
    return new SupabaseMirrorStore(
      createClient(url, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        // Next 가 fetch 를 캐시하면 방금 들어온 응답이 안 보인다.
        global: { fetch: fetchImpl ?? ((input, init) => fetch(input, { ...init, cache: "no-store" })) },
      }),
    );
  }

  async createRoom(room: NewRoom) {
    for (let attempt = 1; ; attempt += 1) {
      const { data, error } = await this.db
        .from("mirror_rooms")
        .insert({
          short_code: newShortCode(),
          owner_token_hash: room.ownerTokenHash,
          nickname: room.nickname,
          mode: room.mode,
          pursuit_id: room.pursuitId,
          self_scores: room.selfScores,
          unlock_threshold: room.unlockThreshold,
        })
        .select("*")
        .single();
      if (!error) return toRoom(data as Row);
      if (error.code !== UNIQUE_VIOLATION || attempt >= CODE_ATTEMPTS) throw dbError("방 만들기", error);
    }
  }

  async findRoom(shortCode: string) {
    const { data, error } = await this.db.from("mirror_rooms").select("*").eq("short_code", shortCode).maybeSingle();
    if (error) throw dbError("방 찾기", error);
    return data ? toRoom(data as Row) : null;
  }

  async hasVoted(roomId: string, voterHash: string) {
    const { data, error } = await this.db
      .from("mirror_responses")
      .select("id")
      .eq("room_id", roomId)
      .eq("voter_hash", voterHash)
      .maybeSingle();
    if (error) throw dbError("참여 여부 확인", error);
    return data !== null;
  }

  async countResponses(roomId: string) {
    const { count, error } = await this.db
      .from("mirror_responses")
      .select("id", { count: "exact", head: true })
      .eq("room_id", roomId);
    if (error) throw dbError("응답 수 세기", error);
    return count ?? 0;
  }

  async listResponses(roomId: string) {
    const all: ResponseRecord[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await this.db
        .from("mirror_responses")
        .select(RESPONSE_COLUMNS)
        .eq("room_id", roomId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw dbError("응답 읽기", error);
      const rows = (data ?? []) as Row[];
      all.push(...rows.map(toResponse));
      if (rows.length < PAGE_SIZE) return all;
    }
  }

  async addResponse(response: NewResponse) {
    const { data, error } = await this.db
      .from("mirror_responses")
      .insert({
        room_id: response.roomId,
        voter_hash: response.voterHash,
        scores: response.scores,
        reality_id: response.realityId,
        testimony_ids: response.testimonyIds,
        note: response.note,
      })
      .select(RESPONSE_COLUMNS)
      .single();
    if (error?.code === UNIQUE_VIOLATION) throw new DuplicateVoteError();
    if (error) throw dbError("응답 저장", error);
    return toResponse(data as Row);
  }

  async setHidden(roomId: string, responseId: string, isHidden: boolean) {
    const { data, error } = await this.db
      .from("mirror_responses")
      .update({ is_hidden: isHidden })
      .eq("room_id", roomId)
      .eq("id", responseId)
      .select("id, is_hidden")
      .maybeSingle();
    if (error) throw dbError("메모 숨김", error);
    return data ? { id: String(data.id), isHidden: data.is_hidden === true } : null;
  }
}

/* ───────── 고르기 ───────── */

const globalStore = globalThis as typeof globalThis & {
  __mirrorMemoryStore?: MemoryState;
  __mirrorMemoryWarned?: boolean;
};
let supabaseStore: SupabaseMirrorStore | undefined;

export function getMirrorStore(): MirrorStore {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) return (supabaseStore ??= SupabaseMirrorStore.connect(url, key));

  if (!globalStore.__mirrorMemoryWarned) {
    globalStore.__mirrorMemoryWarned = true;
    console.warn("[mirror] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 가 없어 메모리 저장소를 씁니다. 서버가 꺼지면 방이 사라집니다.");
  }
  return new MemoryMirrorStore((globalStore.__mirrorMemoryStore ??= { rooms: new Map(), responses: new Map() }));
}
