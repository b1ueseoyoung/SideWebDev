import { content as defaultContent } from "./questions";
import type {
  Grade,
  GradeId,
  MirrorContent,
  ModeId,
  MirrorReport,
  NoteView,
  QuestionGap,
  ResponseRecord,
  Reveal,
  ScaleValue,
  TopClaimedQuestion,
} from "./types";

/** 과대평가로 보는 하한. 레이더·카드 색(코랄/민트)도 이 값으로 갈린다. */
export const OVERRATED_FROM = 8;

const GRADE_FLOORS: readonly (readonly [number, GradeId])[] = [
  [35, "terminal"],
  [20, "royal"],
  [8, "shameless"],
  [-7, "ai_meta"],
  [-19, "humble_like"],
  [-34, "basement"],
  [-Infinity, "no_self_hate"],
];

export type ReportResponse = Pick<
  ResponseRecord,
  "id" | "scores" | "realityId" | "testimonyIds" | "note" | "isHidden" | "createdAt"
>;

const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
/** Math.round 가 내는 -0 을 0 으로 되돌린다. */
const round = (value: number) => Math.round(value) + 0;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function gradeIdFor(egoGap: number): GradeId {
  return GRADE_FLOORS.find(([floor]) => egoGap >= floor)?.[1] ?? "no_self_hate";
}
export function gradeFor(egoGap: number, mode: ModeId, content: MirrorContent = defaultContent): Grade {
  const id = gradeIdFor(egoGap);
  const { title, color, comment, directComment } = content.grades[id];
  const { anonymous, voterNoun } = content.modes[mode];
  return { id, title, color, comment: (anonymous ? comment : (directComment ?? comment)).replaceAll("{voter}", voterNoun) };
}

/** 문항 점수 10개를 축 점수 5개로: 소속 2문항의 평균. */
export function axisMeans(mode: ModeId, scores: number[], content: MirrorContent = defaultContent): number[] {
  const { axes, questions } = content.modes[mode];
  return axes.map((_, axis) => round(mean(scores.filter((_, i) => questions[i]!.axisIndex === axis))));
}

/** score 가 가장 큰 문항의 번호. 동점이면 tieBreakPriority 에서 앞선 문항. */
export function pickIndex(values: number[], priority: number[], score: (value: number) => number): number {
  let best = priority[0] ?? 0;
  for (const index of priority) {
    if (score(values[index] ?? 0) > score(values[best] ?? 0)) best = index;
  }
  return best;
}

export function topClaimedQuestion(
  mode: ModeId,
  selfScores: ScaleValue[],
  content: MirrorContent = defaultContent,
): TopClaimedQuestion {
  const { questions, tieBreakPriority } = content.modes[mode];
  const index = pickIndex(selfScores, tieBreakPriority, (v) => v);
  return { index, ...questions[index]!, score: selfScores[index]! };
}

export function buildReveal(
  mode: ModeId,
  ownerSelfScores: ScaleValue[],
  voterScores: ScaleValue[],
  content: MirrorContent = defaultContent,
): Reveal {
  const { questions, tieBreakPriority } = content.modes[mode];
  const diffs = ownerSelfScores.map((own, i) => voterScores[i]! - own);
  const index = pickIndex(diffs, tieBreakPriority, (v) => -v);
  const question = questions[index]!;
  return {
    ownerSelfScores,
    voterScores,
    diffs,
    biggestShatter: {
      index,
      axisLabel: question.axisLabel,
      selfText: question.selfText,
      ownerScore: ownerSelfScores[index]!,
      voterScore: voterScores[index]!,
      diff: diffs[index]!,
    },
  };
}

/** 많이 나온 순. 동점이면 더 최근 응답에 나온 쪽. responses 는 최신순이어야 한다. */
function rank(idLists: string[][]): { id: string; count: number }[] {
  const tally = new Map<string, { id: string; count: number; latest: number }>();
  idLists.forEach((ids, order) => {
    for (const id of ids) {
      const entry = tally.get(id);
      if (entry) entry.count += 1;
      else tally.set(id, { id, count: 1, latest: order });
    }
  });
  return [...tally.values()].sort((a, b) => b.count - a.count || a.latest - b.latest);
}

export function buildReport(
  input: {
    mode: ModeId;
    selfScores: ScaleValue[];
    responses: ReportResponse[];
    /** true 면 숨긴 메모까지 담는다 (방 주인 화면). */
    includeHiddenNotes?: boolean;
    noteLimit?: number;
  },
  content: MirrorContent = defaultContent,
): MirrorReport | null {
  const { mode, selfScores, includeHiddenNotes = false, noteLimit = Infinity } = input;
  if (input.responses.length === 0) return null;

  const responses = [...input.responses].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const { questions, tieBreakPriority } = content.modes[mode];

  // 숨김은 메모 글만 가린다. 점수·현실·증언은 숨긴 응답까지 모두 센다.
  const avgOther = questions.map((_, i) => round(mean(responses.map((r) => r.scores[i]!))));
  const gap = avgOther.map((other, i) => selfScores[i]! - other);
  const egoGap = round(mean(gap));
  const realitySync = clamp(round(100 - mean(gap.map(Math.abs)) * 1.2), 5, 99);

  const axisSelf = axisMeans(mode, selfScores, content);
  const axisAvgOther = axisMeans(mode, avgOther, content);

  const at = (index: number): QuestionGap => {
    const { id, axisIndex, axisLabel, selfText } = questions[index]!;
    return { index, id, axisIndex, axisLabel, selfText, self: selfScores[index]!, other: avgOther[index]!, gap: gap[index]! };
  };
  const high = pickIndex(gap, tieBreakPriority, (v) => v);
  const low = pickIndex(gap, tieBreakPriority, (v) => -v);

  // JSON 에서 지워진 id 는 보여 줄 글이 없으므로 순위에서 뺀다.
  const reality = rank(responses.map((r) => [r.realityId]))
    .map(({ id, count }) => ({ item: content.realities.find((r) => r.id === id), count }))
    .find((r) => r.item);
  const topTestimonies = rank(responses.map((r) => [...new Set(r.testimonyIds)]))
    .flatMap(({ id, count }) => {
      const item = content.testimonies.find((t) => t.id === id);
      return item ? [{ ...item, count }] : [];
    })
    .slice(0, 2);

  const notes: NoteView[] = responses
    .filter((r) => r.note !== null && (includeHiddenNotes || !r.isHidden))
    .slice(0, noteLimit)
    .map((r) => ({ id: r.id, text: r.note!, isHidden: r.isHidden }));

  return {
    responseCount: responses.length,
    avgOther,
    gap,
    axisSelf,
    axisAvgOther,
    axisGap: axisSelf.map((own, i) => own - axisAvgOther[i]!),
    egoGap,
    realitySync,
    grade: gradeFor(egoGap, mode, content),
    biggestDelusion: gap[high]! > 0 ? at(high) : null,
    hiddenCharm: gap[low]! < 0 ? at(low) : null,
    topReality: reality?.item
      ? { ...reality.item, count: reality.count, percent: round((reality.count / responses.length) * 100) }
      : null,
    topTestimonies,
    notes,
  };
}

export const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);
