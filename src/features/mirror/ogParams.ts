/**
 * /api/og 주소 만들기와 읽기. 문구는 넣지 않고 id 와 숫자만 싣는다.
 * 자유롭게 쓸 수 있는 값은 닉네임뿐이고, 읽을 때 필터를 다시 거친다. 그래서 주소를 고쳐도 아무 말이나 찍을 수 없다.
 */
import { checkNickname } from "./filter";
import { findPursuit, isMode, isScaleValue, QUESTION_COUNT } from "./questions";
import type { ModeId, ScaleValue } from "./types";

export interface InviteOg {
  nickname: string;
  mode: ModeId;
  pursuitId: string;
  claimIndex: number;
  claimScore: ScaleValue;
}
export interface ResultOg {
  nickname: string;
  mode: ModeId;
  pursuitId: string;
  realityId: string | null;
  count: number;
  egoGap: number;
  realitySync: number;
}

export const inviteOgPath = (og: InviteOg) =>
  `/api/og?${new URLSearchParams({ t: "invite", n: og.nickname, m: og.mode, p: og.pursuitId, q: String(og.claimIndex), s: String(og.claimScore) })}`;

export const resultOgPath = (og: ResultOg) =>
  `/api/og?${new URLSearchParams({
    t: "result",
    n: og.nickname,
    m: og.mode,
    p: og.pursuitId,
    r: og.realityId ?? "",
    c: String(og.count),
    g: String(og.egoGap),
    y: String(og.realitySync),
  })}`;

const integer = (value: string | null, min: number, max: number) => {
  const n = value !== null && /^-?\d{1,6}$/.test(value) ? Number(value) : NaN;
  return n >= min && n <= max ? n : null;
};

export function parseOg(params: URLSearchParams): { type: "invite"; data: InviteOg } | { type: "result"; data: ResultOg } | null {
  const nickname = checkNickname(params.get("n"));
  const mode = params.get("m");
  const pursuitId = params.get("p") ?? "";
  if (!nickname.ok || !isMode(mode) || !findPursuit(pursuitId)) return null;
  const base = { nickname: nickname.value, mode, pursuitId };

  if (params.get("t") === "invite") {
    const claimIndex = integer(params.get("q"), 0, QUESTION_COUNT - 1);
    const claimScore = integer(params.get("s"), 0, 100);
    return claimIndex !== null && isScaleValue(claimScore) ? { type: "invite", data: { ...base, claimIndex, claimScore } } : null;
  }
  if (params.get("t") === "result") {
    const count = integer(params.get("c"), 1, 999_999);
    const egoGap = integer(params.get("g"), -100, 100);
    const realitySync = integer(params.get("y"), 5, 99);
    if (count === null || egoGap === null || realitySync === null) return null;
    return { type: "result", data: { ...base, realityId: params.get("r") || null, count, egoGap, realitySync } };
  }
  return null;
}
