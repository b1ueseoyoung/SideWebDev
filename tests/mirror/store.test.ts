import { describe, expect, it } from "vitest";
import {
  createOwnerToken,
  hashOwnerToken,
  normalizeUserAgent,
  takeRateLimit,
  verifyOwnerToken,
  voterHash,
} from "@/features/mirror/security";
import {
  DuplicateVoteError,
  MemoryMirrorStore,
  SHORT_CODE_PATTERN,
  SupabaseMirrorStore,
  type NewResponse,
  type NewRoom,
} from "@/features/mirror/store";

const newRoom = (extra: Partial<NewRoom> = {}): NewRoom => ({
  ownerTokenHash: hashOwnerToken("token"),
  nickname: "블루",
  mode: "x",
  pursuitId: "cool_normal",
  selfScores: [100, 75, 50, 75, 75, 50, 75, 50, 100, 25],
  unlockThreshold: 3,
  ...extra,
});
const newResponse = (roomId: string, voter: string, extra: Partial<NewResponse> = {}): NewResponse => ({
  roomId,
  voterHash: voter,
  scores: [25, 25, 50, 75, 25, 50, 75, 50, 50, 50],
  realityId: "glass_cool",
  testimonyIds: ["pretend_cool"],
  note: null,
  ...extra,
});

describe("MemoryMirrorStore", () => {
  it("방을 만들고 코드로 찾는다", async () => {
    const store = new MemoryMirrorStore();
    const room = await store.createRoom(newRoom());
    expect(room.shortCode).toMatch(/^[2-9A-HJ-NP-Za-km-z]{7}$/);
    expect(room.shortCode).toMatch(SHORT_CODE_PATTERN);
    expect(await store.findRoom(room.shortCode)).toEqual(room);
    expect(await store.findRoom("nope123")).toBeNull();
  });

  it("같은 사람은 한 방에 한 번만, 다른 방에는 따로", async () => {
    const store = new MemoryMirrorStore();
    const [a, b] = [await store.createRoom(newRoom()), await store.createRoom(newRoom())];
    await store.addResponse(newResponse(a.id, "v1"));
    await expect(store.addResponse(newResponse(a.id, "v1"))).rejects.toBeInstanceOf(DuplicateVoteError);
    await store.addResponse(newResponse(b.id, "v1"));
    expect(await store.hasVoted(a.id, "v1")).toBe(true);
    expect(await store.hasVoted(a.id, "v2")).toBe(false);
    expect(await store.countResponses(a.id)).toBe(1);
  });

  it("최신순으로 준다", async () => {
    const store = new MemoryMirrorStore();
    const room = await store.createRoom(newRoom());
    for (const v of ["v1", "v2", "v3"]) await store.addResponse(newResponse(room.id, v));
    expect((await store.listResponses(room.id)).map((r) => r.voterHash)).toEqual(["v3", "v2", "v1"]);
  });

  it("다른 방의 응답은 숨기지 못한다", async () => {
    const store = new MemoryMirrorStore();
    const [a, b] = [await store.createRoom(newRoom()), await store.createRoom(newRoom())];
    const saved = await store.addResponse(newResponse(a.id, "v1", { note: "메모" }));
    expect(await store.setHidden(b.id, saved.id, true)).toBeNull();
    expect((await store.listResponses(a.id))[0]?.isHidden).toBe(false);
    expect(await store.setHidden(a.id, saved.id, true)).toEqual({ id: saved.id, isHidden: true });
    expect((await store.listResponses(a.id))[0]?.isHidden).toBe(true);
  });

  it("돌려준 값을 고쳐도 저장된 값은 그대로다", async () => {
    const store = new MemoryMirrorStore();
    const room = await store.createRoom(newRoom());
    room.selfScores[0] = 0;
    expect((await store.findRoom(room.shortCode))?.selfScores[0]).toBe(100);
  });
});

describe("SupabaseMirrorStore (가짜 HTTP)", () => {
  type Reply = { status?: number; body?: unknown; headers?: Record<string, string> };
  const connect = (replies: Reply[]) => {
    const calls: { method: string; url: URL; body: unknown; headers: Headers }[] = [];
    const store = SupabaseMirrorStore.connect("https://example.supabase.co", "service-key", (async (input, init) => {
      const reply = replies[calls.length]!;
      calls.push({
        method: init?.method ?? "GET",
        url: new URL(String(input)),
        body: init?.body ? JSON.parse(String(init.body)) : null,
        headers: new Headers(init?.headers),
      });
      return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
        status: reply.status ?? 200,
        headers: { "content-type": "application/json", ...reply.headers },
      });
    }) as typeof fetch);
    return { store, calls };
  };
  const conflict: Reply = { status: 409, body: { code: "23505", message: "duplicate key", details: null, hint: null } };
  const row = (i: number) => ({
    id: `r${i}`, room_id: "room", voter_hash: `v${i}`, scores: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], reality_id: "all_talk",
    testimony_ids: ["never_yield"], note: null, is_hidden: false, created_at: "2026-01-01T00:00:00Z",
  });

  it("코드가 겹치면 새 코드로 다시 만든다", async () => {
    const saved = {
      id: "room", short_code: "abcdefg", owner_token_hash: "h", nickname: "블루", mode: "x", pursuit_id: "cool_normal",
      self_scores: [100, 75, 50, 75, 75, 50, 75, 50, 100, 25], unlock_threshold: 3, created_at: "2026-01-01T00:00:00Z",
    };
    const { store, calls } = connect([conflict, { status: 201, body: saved }]);
    expect((await store.createRoom(newRoom())).shortCode).toBe("abcdefg");
    const codes = calls.map((c) => (c.body as { short_code: string }).short_code);
    expect(new Set(codes).size).toBe(2);
    expect(calls[0]?.headers.get("authorization")).toBe("Bearer service-key");
  });

  it("중복 투표를 DuplicateVoteError 로 바꾼다", async () => {
    const { store } = connect([conflict]);
    await expect(store.addResponse(newResponse("room", "v1"))).rejects.toBeInstanceOf(DuplicateVoteError);
  });

  it("응답이 1000개를 넘어도 끝까지 읽는다", async () => {
    const page = Array.from({ length: 1000 }, (_, i) => row(i));
    const { store, calls } = connect([{ body: page }, { body: [row(1000)] }]);
    expect(await store.listResponses("room")).toHaveLength(1001);
    expect(calls.map((c) => c.url.searchParams.get("offset"))).toEqual(["0", "1000"]);
  });

  it("숨김은 방과 응답을 함께 조건으로 건다", async () => {
    const { store, calls } = connect([{ body: [] }]);
    expect(await store.setHidden("room", "r1", true)).toBeNull();
    expect(calls[0]?.method).toBe("PATCH");
    expect(calls[0]?.url.searchParams.get("room_id")).toBe("eq.room");
    expect(calls[0]?.url.searchParams.get("id")).toBe("eq.r1");
  });

  it("다른 오류는 그대로 드러낸다", async () => {
    const { store } = connect([{ status: 401, body: { code: "42501", message: "permission denied" } }]);
    await expect(store.findRoom("abcdefg")).rejects.toThrow(/permission denied/);
  });
});

describe("보안", () => {
  it("관리 토큰은 해시로만 확인한다", () => {
    const token = createOwnerToken();
    expect(token).toMatch(/^[0-9a-f]{48}$/);
    expect(verifyOwnerToken(token, hashOwnerToken(token))).toBe(true);
    expect(verifyOwnerToken(token + "0", hashOwnerToken(token))).toBe(false);
    expect(verifyOwnerToken(null, hashOwnerToken(token))).toBe(false);
    expect(verifyOwnerToken(token, "깨진 값")).toBe(false);
  });

  it("투표자 해시는 앱 버전이 바뀌어도 같고, 방·IP 가 다르면 다르다", () => {
    const headers = (ip: string, version: string) =>
      new Headers({ "x-forwarded-for": `${ip}, 10.0.0.1`, "user-agent": `Mozilla/5.0 (iPhone; CPU iPhone OS ${version}) KAKAOTALK ${version}` });
    const base = voterHash(headers("1.1.1.1", "18.1"), "room-a");
    expect(voterHash(headers("1.1.1.1", "18.2.1"), "room-a")).toBe(base);
    expect(voterHash(headers("2.2.2.2", "18.1"), "room-a")).not.toBe(base);
    expect(voterHash(headers("1.1.1.1", "18.1"), "room-b")).not.toBe(base);
    expect(normalizeUserAgent("A".repeat(500))).toHaveLength(120);
  });

  it("레이트리밋은 창이 지나면 풀린다", () => {
    const at = (now: number) => takeRateLimit("test:ip", { limit: 2, windowMs: 1000, now });
    expect(at(0).ok).toBe(true);
    expect(at(100).ok).toBe(true);
    expect(at(200)).toEqual({ ok: false, retryAfterSec: 1 });
    expect(at(1001).ok).toBe(true);
  });
});
