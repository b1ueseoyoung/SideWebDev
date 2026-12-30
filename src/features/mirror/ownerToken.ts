/** 방 주인 토큰과 내가 낸 답을 이 브라우저에 보관한다. 저장이 막힌 웹뷰에서는 화면이 떠 있는 동안만 기억한다. */
import { QUESTION_COUNT } from "./questions";
import type { Reveal } from "./types";

const memory = new Map<string, string>();
const listeners = new Set<() => void>();
const ownerKey = (code: string) => `mirror_owner_${code}`;
const revealKey = (code: string) => `mirror_reveal_${code}`;

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}
function write(key: string, value: string | null) {
  if (value === null) memory.delete(key);
  else memory.set(key, value);
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // 사파리 비공개 모드·저장 차단 웹뷰: 메모리에만 남긴다.
  }
  listeners.forEach((notify) => notify());
}

export const readOwnerToken = (code: string) => read(ownerKey(code));
export const saveOwnerToken = (code: string, token: string | null) => write(ownerKey(code), token);
/** 주인 토큰이나 저장된 답이 바뀌면 알린다. */
export function subscribeStored(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export const saveReveal = (code: string, reveal: Reveal) => write(revealKey(code), JSON.stringify(reveal));
function parseReveal(raw: string | null): Reveal | null {
  try {
    const parsed = JSON.parse(raw ?? "null") as Reveal | null;
    return parsed && Array.isArray(parsed.diffs) && parsed.diffs.length === QUESTION_COUNT ? parsed : null;
  } catch {
    return null;
  }
}
/** 저장값이 그대로면 같은 객체를 돌려준다. useSyncExternalStore 는 매번 새 객체를 주면 끝없이 다시 그린다. */
let lastRead: { raw: string | null; reveal: Reveal | null } = { raw: null, reveal: null };
export function readReveal(code: string): Reveal | null {
  const raw = read(revealKey(code));
  if (raw !== lastRead.raw) lastRead = { raw, reveal: parseReveal(raw) };
  return lastRead.reveal;
}
