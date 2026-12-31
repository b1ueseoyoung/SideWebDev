import { describe, expect, it } from "vitest";
import raw from "@/data/questions.json";
import { modeCopy, withSubject } from "@/features/mirror/copy";
import { AXIS_COUNT, content, DEFAULT_MODE, defaultStampId, findPursuit, findStamp, isMode, isScoreList, MODE_IDS, parseContent, pursuitLabel, QUESTION_COUNT, testimoniesFor } from "@/features/mirror/questions";

type Json = typeof raw;
/** JSON 을 복사해 한 군데만 망가뜨린다. */
const broken = (edit: (json: Json) => void) => {
  const copy = structuredClone(raw);
  edit(copy);
  return () => parseContent(copy);
};

describe("4개 모드 × 5축 × 10문항", () => {
  it("모드는 넷이고 기본은 x", () => {
    expect(MODE_IDS).toEqual(["x", "insta", "kakao", "couple"]);
    expect(Object.keys(raw.modes)).toEqual([...MODE_IDS]);
    expect(DEFAULT_MODE).toBe("x");
    expect(isMode("couple")).toBe(true);
    for (const old of ["friend", "toString", "", null]) expect(isMode(old)).toBe(false);
  });

  it.each(MODE_IDS)("%s: 축마다 문항이 정확히 둘", (id) => {
    const { axes, questions, tieBreakPriority } = content.modes[id];
    expect(axes).toHaveLength(AXIS_COUNT);
    expect(questions).toHaveLength(QUESTION_COUNT);
    expect(questions.map((q) => q.axisIndex)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
    for (const q of questions) expect(q.axisLabel).toBe(axes[q.axisIndex]);
    expect([...tieBreakPriority].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(new Set(questions.map((q) => q.selfText)).size).toBe(QUESTION_COUNT);
    expect(new Set(questions.map((q) => q.cardText)).size).toBe(QUESTION_COUNT);
  });

  it.each(MODE_IDS)("%s: 답하는 사람 문항은 '이 사람, …' 시점", (id) => {
    for (const q of content.modes[id].questions) {
      expect(q.voterText).toMatch(/^이 사람, /);
      // 연인 모드의 "나"는 답하는 연인 본인이라 맞는 말이고, "상대방"이 남아 있으면 누구인지 헷갈린다
      expect(q.voterText).not.toMatch(id === "couple" ? /상대방/ : /내 생각|나를|내 얘기|나만/);
    }
  });

  it("모드별 공개 인원, 호칭, 카드 문구", () => {
    const pick = MODE_IDS.map((id) => {
      const { label, unlockThreshold, voterNoun, cardSubtitle } = content.modes[id];
      return [label, unlockThreshold, voterNoun, cardSubtitle];
    });
    expect(pick).toEqual([
      ["X · 트친", 3, "트친", "트친들이 증언한 내 탐라 현실"],
      ["인스타 · 인친", 3, "인친", "인친들이 보는 내 스토리 vs 실제"],
      ["카톡 · 현생 친구", 3, "친구", "단톡방 애들이 폭로한 내 현생"],
      ["연인", 1, "연인", "연인이 진단한 내 연애 거울치료"],
    ]);
  });

  it("점수는 정해진 값으로 10개여야 한다", () => {
    expect(isScoreList(Array(10).fill(75))).toBe(true);
    for (const bad of [Array(7).fill(75), Array(11).fill(75), Array(10).fill(60), [...Array(9).fill(75), "75"]]) expect(isScoreList(bad)).toBe(false);
  });
});

describe("연인 모드는 1:1", () => {
  const strings = (mode: (typeof MODE_IDS)[number]) =>
    Object.values(modeCopy(mode)).flatMap((v) => (typeof v === "function" ? [(v as (a: number, b: unknown) => string)(1, 1)] : v)).join("\n");

  it("썸이라는 말이 어디에도 없다", () => {
    expect(JSON.stringify(raw)).not.toContain("썸");
    expect(content.modes.couple.questions[9]!.selfText).toBe("솔직히 이 정도면 나 꽤 다정하고 괜찮은 애인이다");
  });

  it("연인 모드 안내에는 익명이 없고, 나머지 셋에는 있다", () => {
    expect(modeCopy("couple").rule).toBe("1:1 커플 직구 거울치료 (연인 완료 즉시 공개)");
    expect(modeCopy("couple").cardCta).toBe("25초 1:1 거울치료");
    expect(strings("couple")).not.toContain("익명");
    for (const mode of ["x", "insta", "kakao"] as const) {
      expect(modeCopy(mode).cardCta).toBe("25초 익명 거울치료");
      expect(modeCopy(mode).testimonyTitle).toContain("익명");
    }
  });

  it("익명일 때만 말이 되는 증언은 빠진다", () => {
    expect(testimoniesFor("couple").map((t) => t.label).join()).not.toContain("익명");
    expect(testimoniesFor("x")).toHaveLength(raw.testimonies.length);
  });

  it("받침에 맞춰 이/가를 붙인다", () => {
    expect([withSubject("연인"), withSubject("친구")]).toEqual(["연인이", "친구가"]);
  });
});

describe("questions.json 검사", () => {
  it("지금 들어 있는 내용이 규칙에 맞는다", () => {
    expect(() => parseContent(raw)).not.toThrow();
    expect(content.pursuits).toHaveLength(6);
    expect(content.realities).toHaveLength(8);
    expect(content.testimonies).toHaveLength(14);
  });

  it("반박 도장은 이모지 없이 짧은 네 가지이고, 안 찍을 수도 있다", () => {
    expect(content.rebuttalStamps.map((s) => s.label)).toEqual(["인정 못 함", "억울함", "반박 불가", "내가 맞지"]);
    expect(JSON.stringify(raw.rebuttalStamps)).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(findStamp("deny")?.label).toBe("인정 못 함");
    expect(findStamp(null)).toBeUndefined();
    const labels = [100, 8, 7, 0, -7, -8, -100].map((egoGap) => findStamp(defaultStampId(egoGap))?.label);
    expect(labels).toEqual(["인정 못 함", "인정 못 함", "내가 맞지", "내가 맞지", "내가 맞지", undefined, undefined]);
    expect(broken((j) => (j.rebuttalStamps[0]!.label = "한 줄에 안 들어가는 도장"))).toThrow(/rebuttalStamps\[0\]\.label/);
  });

  it("겹치는 id 를 위치와 함께 알려 준다", () => {
    expect(broken((j) => (j.pursuits[1]!.id = j.pursuits[0]!.id))).toThrow(/pursuits.*cool_normal/);
    expect(broken((j) => (j.modes.x.questions[3]!.id = "cool_mention"))).toThrow(/modes\.x\.questions.*cool_mention/);
    expect(broken((j) => (j.testimonies[2]!.id = j.testimonies[0]!.id))).toThrow(/testimonies/);
  });

  it("너무 길거나 빈 문구를 막는다", () => {
    expect(broken((j) => (j.realities[0]!.label = "가".repeat(21)))).toThrow(/realities\[0\]\.label.*20자/);
    expect(broken((j) => (j.realities[0]!.tone = "cold"))).toThrow(/realities\[0\]\.tone/);
    expect(broken((j) => (j.modes.couple.questions[9]!.selfText = " "))).toThrow(/modes\.couple\.questions\[9\]\.selfText/);
    expect(broken((j) => (j.modes.x.questions[0]!.cardText = "카드에 크게 찍기에는 너무 긴 주장"))).toThrow(/modes\.x\.questions\[0\]\.cardText/);
    expect(broken((j) => (j.modes.insta.cardSubtitle = ""))).toThrow(/modes\.insta\.cardSubtitle/);
  });

  it("축과 문항 수를 검사한다", () => {
    expect(broken((j) => j.modes.x.questions.pop())).toThrow(/정확히 10개/);
    expect(broken((j) => j.modes.x.axes.pop())).toThrow(/modes\.x\.axes.*정확히 5개/);
    expect(broken((j) => (j.modes.kakao.axes[1] = j.modes.kakao.axes[0]!))).toThrow(/modes\.kakao\.axes/);
    expect(broken((j) => (j.modes.kakao.questions[2]!.axisIndex = 0))).toThrow(/"카톡·답장" 축의 문항이 2개여야/);
    for (const bad of [5, -1, 1.5]) expect(broken((j) => (j.modes.x.questions[0]!.axisIndex = bad))).toThrow(/questions\[0\]\.axisIndex/);
  });

  it("동점 순서, 공개 인원, 스케일 값, 색을 검사한다", () => {
    expect(broken((j) => (j.modes.x.tieBreakPriority = [0, 0, 1, 2, 3, 4, 5, 6, 7, 8]))).toThrow(/tieBreakPriority/);
    for (const bad of [0, 1.5, 11]) expect(broken((j) => (j.modes.couple.unlockThreshold = bad))).toThrow(/unlockThreshold/);
    expect(broken((j) => (j.scale[1]!.value = 30))).toThrow(/scale\[1\]/);
    expect(broken((j) => (j.rebuttalStamps[0]!.color = "red"))).toThrow(/#RRGGBB/);
  });

  it("지워진 추구미를 쓰던 방도 이름표가 나온다", () => {
    expect(findPursuit("cool_normal")?.label).toBe("차분하고 쿨한 정상인");
    expect(pursuitLabel("gone")).toBe("비공개 추구미");
  });
});
