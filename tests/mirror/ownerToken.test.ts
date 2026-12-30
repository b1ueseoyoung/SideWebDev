import { afterEach, describe, expect, it, vi } from "vitest";
import { readOwnerToken, readReveal, saveOwnerToken, saveReveal } from "@/features/mirror/ownerToken";
import { QUESTION_COUNT } from "@/features/mirror/questions";
import type { Reveal } from "@/features/mirror/types";

const makeReveal = (length: number): Reveal => ({
  ownerSelfScores: Array(length).fill(100),
  voterScores: Array(length).fill(25),
  diffs: Array(length).fill(-75),
  biggestShatter: {
    index: 0,
    axisLabel: "멘탈 쿨함",
    selfText: "긁혀도 금방 털어낸다",
    ownerScore: 100,
    voterScore: 25,
    diff: -75,
  },
});

const stubLocalStorage = () => {
  const data = new Map<string, string>();
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      data.set(k, v);
    },
    removeItem: (k: string) => {
      data.delete(k);
    },
  };
  vi.stubGlobal("window", { localStorage: storage });
  return data;
};

describe("ownerToken", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("10문항 리빌을 저장하고 다시 읽는다", () => {
    stubLocalStorage();
    const reveal = makeReveal(QUESTION_COUNT);
    saveReveal("room10", reveal);
    expect(readReveal("room10")).toEqual(reveal);
  });

  it("예전 7문항 길이의 리빌은 무시하고 null 을 준다", () => {
    stubLocalStorage();
    saveReveal("room7", makeReveal(7));
    expect(readReveal("room7")).toBeNull();
  });

  it("주인 토큰 저장과 삭제가 동작한다", () => {
    const data = stubLocalStorage();
    saveOwnerToken("abc1234", "tok_test");
    expect(readOwnerToken("abc1234")).toBe("tok_test");
    saveOwnerToken("abc1234", null);
    expect(readOwnerToken("abc1234")).toBeNull();
    expect(data.size).toBe(0);
  });
});
