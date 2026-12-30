import { describe, expect, it } from "vitest";
import { axisMeans, buildReport, buildReveal, gradeFor, gradeIdFor, topClaimedQuestion, type ReportResponse } from "@/features/mirror/engine";
import { content, MODE_IDS } from "@/features/mirror/questions";
import type { ScaleValue } from "@/features/mirror/types";

const all = (v: ScaleValue): ScaleValue[] => Array(10).fill(v);
let clock = 0;
const response = (scores: ScaleValue[], extra: Partial<ReportResponse> = {}): ReportResponse => ({
  id: `r${(clock += 1)}`,
  scores,
  realityId: "glass_cool",
  testimonyIds: ["pretend_cool"],
  note: null,
  isHidden: false,
  createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, clock)).toISOString(),
  ...extra,
});
const report = (selfScores: ScaleValue[], responses: ReportResponse[], includeHiddenNotes = false) =>
  buildReport({ mode: "x", selfScores, responses, includeHiddenNotes })!;

describe("등급 경계", () => {
  it.each([
    [100, "terminal"], [35, "terminal"], [34, "royal"], [20, "royal"], [19, "shameless"], [8, "shameless"],
    [7, "ai_meta"], [0, "ai_meta"], [-7, "ai_meta"], [-8, "humble_like"], [-19, "humble_like"],
    [-20, "basement"], [-34, "basement"], [-35, "no_self_hate"], [-100, "no_self_hate"],
  ])("%i → %s", (egoGap, id) => expect(gradeIdFor(egoGap)).toBe(id));
});

describe("등급 문구", () => {
  it("모드의 호칭이 들어가고, 연인 모드에는 익명이 없다", () => {
    expect(gradeFor(50, "x").comment).toBe("자기애가 대기권 돌파. 트친들이 참다못해 익명으로 터짐");
    expect(gradeFor(50, "kakao").comment).toContain("친구들이");
    expect(gradeFor(50, "couple").comment).toBe("자기애가 대기권 돌파. 연인이 참다못해 직구로 터짐");
    for (const mode of MODE_IDS) for (const gap of [50, 25, 10, 0, -10, -25, -50]) expect(gradeFor(gap, mode).comment).not.toMatch(/[{}]/);
  });
});

describe("집계", () => {
  it("응답이 없으면 null", () => {
    expect(buildReport({ mode: "x", selfScores: all(50), responses: [] })).toBeNull();
  });

  it("평균·갭·자아도취·메타인지", () => {
    const r = report(
      [100, 75, 50, 75, 75, 50, 75, 50, 100, 25],
      [response([25, 25, 50, 75, 25, 50, 75, 50, 50, 50]), response([50, 25, 50, 75, 25, 50, 75, 50, 50, 50])],
    );
    expect(r.avgOther).toEqual([38, 25, 50, 75, 25, 50, 75, 50, 50, 50]);
    expect(r.gap).toEqual([62, 50, 0, 0, 50, 0, 0, 0, 50, -25]);
    expect(r.egoGap).toBe(19); // 187 / 10 = 18.7
    expect(r.realitySync).toBe(72); // 100 - 23.7 * 1.2 = 71.56
    expect(r.grade.id).toBe("shameless");
    expect(r.biggestDelusion).toMatchObject({ index: 0, id: "cool_mention", axisIndex: 0, axisLabel: "멘탈 쿨함", self: 100, other: 38, gap: 62 });
    expect(r.hiddenCharm).toMatchObject({ index: 9, id: "real_likable", axisIndex: 4, axisLabel: "본계·호감", gap: -25 });
  });

  it("축 점수는 소속 2문항의 평균", () => {
    const r = report(
      [100, 75, 50, 75, 75, 50, 75, 50, 100, 25],
      [response([25, 25, 50, 75, 25, 50, 75, 50, 50, 50]), response([50, 25, 50, 75, 25, 50, 75, 50, 50, 50])],
    );
    expect(r.axisSelf).toEqual([88, 63, 63, 63, 63]);
    expect(r.axisAvgOther).toEqual([32, 63, 38, 63, 50]);
    expect(r.axisGap).toEqual([56, 0, 25, 0, 13]);
  });

  it.each(MODE_IDS)("%s: 한 문항만 100 이면 그 문항의 축만 50", (mode) => {
    content.modes[mode].questions.forEach((q, i) => {
      const scores = all(0).map((_, k) => (k === i ? 100 : 0));
      expect(axisMeans(mode, scores)).toEqual([0, 1, 2, 3, 4].map((axis) => (axis === q.axisIndex ? 50 : 0)));
    });
  });

  it("한 축 안에서 갈린 두 문항은 축에서는 비겨도 문항 단위로 잡힌다", () => {
    const r = report([100, 0, 50, 50, 50, 50, 50, 50, 50, 50], [response([0, 100, 50, 50, 50, 50, 50, 50, 50, 50])]);
    expect(r.axisGap).toEqual([0, 0, 0, 0, 0]);
    expect(r.biggestDelusion).toMatchObject({ index: 0, gap: 100 });
    expect(r.hiddenCharm).toMatchObject({ index: 1, gap: -100 });
  });

  it("메타인지는 5~99 를 벗어나지 않는다", () => {
    expect(report(all(100), [response(all(0))]).realitySync).toBe(5);
    expect(report(all(50), [response(all(50))]).realitySync).toBe(99);
  });

  it("완전히 일치하면 착각도 숨은 장점도 없다", () => {
    const r = report(all(75), [response(all(75))]);
    expect(r.biggestDelusion).toBeNull();
    expect(r.hiddenCharm).toBeNull();
    expect(Object.is(r.egoGap, 0)).toBe(true);
  });

  it("갭이 같으면 tieBreakPriority 가 앞선 문항을 고른다", () => {
    // x 의 순서는 0, 2, 3, 4, 1, 5, 8, 6, 7, 9
    const over = report([50, 100, 100, 50, 50, 50, 50, 50, 50, 50], [response(all(50))]);
    expect(over.biggestDelusion?.index).toBe(2);
    const under = report([50, 50, 50, 50, 50, 50, 0, 0, 0, 0], [response(all(50))]);
    expect(under.hiddenCharm?.index).toBe(8);
  });

  it("현실 1위가 동점이면 최신 응답 쪽", () => {
    const older = response(all(50), { realityId: "glass_cool" });
    const newer = response(all(50), { realityId: "all_talk" });
    expect(report(all(50), [older, newer]).topReality).toMatchObject({ id: "all_talk", count: 1, percent: 50 });
    expect(report(all(50), [newer, older]).topReality?.id).toBe("all_talk"); // 넘긴 순서와 상관없다
  });

  it("증언은 많이 나온 둘", () => {
    const r = report(all(50), [
      response(all(50), { testimonyIds: ["never_yield", "pretend_cool"] }),
      response(all(50), { testimonyIds: ["never_yield"] }),
      response(all(50), { testimonyIds: ["good_rep"] }),
      response(all(50), { testimonyIds: ["good_rep", "never_yield"] }),
    ]);
    expect(r.topTestimonies.map((t) => [t.id, t.count])).toEqual([["never_yield", 3], ["good_rep", 2]]);
  });

  it("JSON 에서 지워진 id 는 건너뛴다", () => {
    const r = report(all(50), [response(all(50), { realityId: "gone", testimonyIds: ["gone"] })]);
    expect(r.topReality).toBeNull();
    expect(r.topTestimonies).toEqual([]);
  });
});

describe("메모 숨김", () => {
  const visible = response(all(0), { note: "보이는 말", testimonyIds: ["never_yield"] });
  const hidden = response(all(100), { note: "숨긴 말", isHidden: true, realityId: "all_talk", testimonyIds: ["good_rep"] });

  it("숨겨도 점수·현실·증언은 그대로다", () => {
    const before = report(all(75), [visible, { ...hidden, isHidden: false }]);
    const after = report(all(75), [visible, hidden]);
    expect({ ...after, notes: [] }).toEqual({ ...before, notes: [] });
    expect(after.notes.map((n) => n.text)).toEqual(["보이는 말"]);
  });

  it("방 주인에게는 숨긴 메모도 표시와 함께 준다", () => {
    expect(report(all(75), [visible, hidden], true).notes).toEqual([
      { id: hidden.id, text: "숨긴 말", isHidden: true },
      { id: visible.id, text: "보이는 말", isHidden: false },
    ]);
  });
});

describe("최고 주장과 1:1 리빌", () => {
  it("동점이면 가장 긁히는 문항부터", () => {
    expect(MODE_IDS.map((mode) => topClaimedQuestion(mode, all(100)).index)).toEqual([0, 1, 0, 1]);
    expect(topClaimedQuestion("x", [50, 100, 100, 50, 50, 50, 50, 50, 50, 50]).id).toBe("normal_calm");
    expect(topClaimedQuestion("couple", all(75)).selfText).toBe("다투거나 분위기 싸해지면 자존심 안 세우고 먼저 손 내미는 편이다");
  });

  it("가장 크게 깎은 문항을 돌려준다", () => {
    const reveal = buildReveal("x", [100, 75, 50, 75, 75, 50, 75, 50, 100, 25], [25, 25, 50, 75, 25, 50, 75, 50, 50, 50]);
    expect(reveal.diffs).toEqual([-75, -50, 0, 0, -50, 0, 0, 0, -50, 25]);
    expect(reveal.biggestShatter).toMatchObject({ index: 0, axisLabel: "멘탈 쿨함", ownerScore: 100, voterScore: 25, diff: -75 });
  });

  it("전부 편들어 주면 diff 가 0 이상", () => {
    expect(buildReveal("couple", all(50), all(75)).biggestShatter.diff).toBe(25);
  });
});
