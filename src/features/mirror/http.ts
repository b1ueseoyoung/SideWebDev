import "server-only";
import { verifyOwnerToken } from "./security";
import { getMirrorStore, SHORT_CODE_PATTERN, type MirrorStore } from "./store";
import type { ApiErrorBody, RoomRecord } from "./types";

export const OWNER_HEADER = "x-mirror-owner-token";

/** 보는 사람마다 내용이 다르므로 어디에도 캐시하지 않는다. */
const NO_STORE = { "Cache-Control": "private, no-store" };

export const json = (body: unknown, status = 200, headers?: HeadersInit) =>
  Response.json(body, { status, headers: { ...NO_STORE, ...headers } });

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly headers?: HeadersInit,
  ) {
    super(message);
  }
}
export const badRequest = (message: string) => new ApiError(400, "invalid_request", message);
export const roomNotFound = () => new ApiError(404, "room_not_found", "이 거울은 찾을 수 없어요.");

export async function handle(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof ApiError) {
      const body: ApiErrorBody = { error: { code: error.code, message: error.message } };
      return json(body, error.status, error.headers);
    }
    console.error("[mirror] API 오류", error);
    const body: ApiErrorBody = { error: { code: "server_error", message: "거울에 김이 서렸어요. 잠시 뒤에 다시 시도해 주세요." } };
    return json(body, 500);
  }
}

export async function readObject(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw badRequest("요청 형식이 맞지 않아요.");
  return body as Record<string, unknown>;
}

export async function requireRoom(code: string): Promise<{ store: MirrorStore; room: RoomRecord }> {
  if (!SHORT_CODE_PATTERN.test(code)) throw roomNotFound();
  const store = getMirrorStore();
  const room = await store.findRoom(code);
  if (!room) throw roomNotFound();
  return { store, room };
}

export const isOwnerRequest = (request: Request, room: RoomRecord) =>
  verifyOwnerToken(request.headers.get(OWNER_HEADER), room.ownerTokenHash);
