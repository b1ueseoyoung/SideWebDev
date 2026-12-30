/** 브라우저에서 API 를 부르는 함수. */
import type { ApiErrorBody, CreateRoomResult, ModeId, RoomView, ScaleValue, SubmitResponseResult } from "./types";

export class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(path: string, options: { method?: string; body?: unknown; ownerToken?: string | null } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: options.method ?? "GET",
      cache: "no-store",
      headers: {
        ...(options.body === undefined ? {} : { "content-type": "application/json" }),
        ...(options.ownerToken ? { "x-mirror-owner-token": options.ownerToken } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new RequestError(0, "연결이 끊겼어요. 인터넷을 확인하고 다시 시도해 주세요.");
  }
  const data = (await response.json().catch(() => null)) as T | ApiErrorBody | null;
  if (!response.ok || data === null) {
    const message = data && typeof data === "object" && "error" in data ? data.error.message : "잠시 뒤에 다시 시도해 주세요.";
    throw new RequestError(response.status, message);
  }
  return data as T;
}

export const createRoom = (body: { nickname: string; mode: ModeId; pursuitId: string; selfScores: ScaleValue[] }) =>
  call<CreateRoomResult>("/api/rooms", { method: "POST", body });

export const fetchRoom = (code: string, ownerToken: string | null) => call<RoomView>(`/api/rooms/${code}`, { ownerToken });

export const submitResponse = (
  code: string,
  body: { scores: ScaleValue[]; realityId: string; testimonyIds: string[]; note: string | null },
) => call<SubmitResponseResult>(`/api/rooms/${code}/responses`, { method: "POST", body });

export const setNoteHidden = (code: string, responseId: string, isHidden: boolean, ownerToken: string) =>
  call<{ id: string; isHidden: boolean }>(`/api/rooms/${code}/responses/${responseId}`, {
    method: "PATCH",
    body: { isHidden },
    ownerToken,
  });

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : "잠시 뒤에 다시 시도해 주세요.");
