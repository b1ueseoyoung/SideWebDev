import raw from "@/data/questions.json";
import type {
  GradeId,
  LabelItem,
  MirrorContent,
  ModeId,
  ModeContent,
  Question,
  Reality,
  RebuttalStamp,
  ScaleValue,
  Testimony,
} from "./types";

export const AXIS_COUNT = 5;
export const QUESTIONS_PER_AXIS = 2;
export const QUESTION_COUNT = AXIS_COUNT * QUESTIONS_PER_AXIS;
export const SCALE_VALUES: readonly ScaleValue[] = [0, 25, 50, 75, 100];
export const MODE_IDS: readonly ModeId[] = ["x", "insta", "kakao", "couple"];
export const DEFAULT_MODE: ModeId = "x";
export const GRADE_IDS: readonly GradeId[] = [
  "terminal",
  "royal",
  "shameless",
  "ai_meta",
  "humble_like",
  "basement",
  "no_self_hate",
];

/* questions.json 을 손으로 고치다 실수했을 때, 어디가 틀렸는지 바로 알 수 있게 경로를 적어 던진다. */

function fail(path: string, reason: string): never {
  throw new Error(`[questions.json] ${path}: ${reason}`);
}
function obj(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) fail(path, "객체여야 합니다");
  return value as Record<string, unknown>;
}
function list(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value) || value.length === 0) fail(path, "비어 있지 않은 배열이어야 합니다");
  return value as unknown[];
}
function text(value: unknown, path: string, max: number): string {
  if (typeof value !== "string" || value.trim() === "") fail(path, "빈 문자열이 아니어야 합니다");
  if ([...value].length > max) fail(path, `${max}자를 넘습니다 (현재 ${[...value].length}자)`);
  return value;
}
function identifier(value: unknown, path: string): string {
  const id = text(value, path, 40);
  if (!/^[a-z][a-z0-9_]*$/.test(id)) fail(path, "id 는 영문 소문자·숫자·_ 만 씁니다");
  return id;
}
function hexColor(value: unknown, path: string): string {
  const color = text(value, path, 7);
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) fail(path, "#RRGGBB 형식이어야 합니다");
  return color;
}
function flag(value: unknown, path: string): boolean {
  if (typeof value !== "boolean") fail(path, "true 또는 false 여야 합니다");
  return value as boolean;
}
function tone(value: unknown, path: string): Testimony["tone"] {
  if (value !== "roast" && value !== "warm") fail(path, "roast 또는 warm 이어야 합니다");
  return value as Testimony["tone"];
}
function uniqueIds<T extends { id: string }>(items: T[], path: string): T[] {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) fail(path, `id 가 겹칩니다: ${item.id}`);
    seen.add(item.id);
  }
  return items;
}

function parseLabels(value: unknown, path: string, max: number): LabelItem[] {
  return uniqueIds(
    list(value, path).map((item, i) => {
      const o = obj(item, `${path}[${i}]`);
      return { id: identifier(o.id, `${path}[${i}].id`), label: text(o.label, `${path}[${i}].label`, max) };
    }),
    path,
  );
}

function parseMode(value: unknown, id: ModeId): ModeContent {
  const path = `modes.${id}`;
  const o = obj(value, path);
  if (o.id !== id) fail(`${path}.id`, `"${id}" 여야 합니다`);

  const axes = list(o.axes, `${path}.axes`).map((axis, i) => text(axis, `${path}.axes[${i}]`, 8));
  if (axes.length !== AXIS_COUNT) fail(`${path}.axes`, `정확히 ${AXIS_COUNT}개여야 합니다`);
  if (new Set(axes).size !== AXIS_COUNT) fail(`${path}.axes`, "축 이름이 겹칩니다");

  const questions: Question[] = uniqueIds(
    list(o.questions, `${path}.questions`).map((item, i) => {
      const q = obj(item, `${path}.questions[${i}]`);
      const axisLabel = axes[q.axisIndex as number];
      if (axisLabel === undefined) fail(`${path}.questions[${i}].axisIndex`, `0~${AXIS_COUNT - 1} 이어야 합니다`);
      return {
        id: identifier(q.id, `${path}.questions[${i}].id`),
        axisIndex: q.axisIndex as number,
        axisLabel,
        selfText: text(q.selfText, `${path}.questions[${i}].selfText`, 70),
        cardText: text(q.cardText, `${path}.questions[${i}].cardText`, 14),
        voterText: text(q.voterText, `${path}.questions[${i}].voterText`, 70),
      };
    }),
    `${path}.questions`,
  );
  if (questions.length !== QUESTION_COUNT) fail(`${path}.questions`, `정확히 ${QUESTION_COUNT}개여야 합니다`);
  axes.forEach((axis, i) => {
    const count = questions.filter((q) => q.axisIndex === i).length;
    if (count !== QUESTIONS_PER_AXIS) fail(`${path}.questions`, `"${axis}" 축의 문항이 ${QUESTIONS_PER_AXIS}개여야 합니다 (현재 ${count}개)`);
  });

  const priority = list(o.tieBreakPriority, `${path}.tieBreakPriority`);
  const sorted = [...priority].sort((a, b) => Number(a) - Number(b));
  if (priority.length !== QUESTION_COUNT || sorted.some((n, i) => n !== i)) {
    fail(`${path}.tieBreakPriority`, `0~${QUESTION_COUNT - 1} 을 한 번씩 써야 합니다`);
  }

  const unlockThreshold = Number(o.unlockThreshold);
  if (!Number.isInteger(o.unlockThreshold) || unlockThreshold < 1 || unlockThreshold > 10) {
    fail(`${path}.unlockThreshold`, "1~10 사이 정수여야 합니다");
  }

  return {
    id,
    label: text(o.label, `${path}.label`, 24),
    shortLabel: text(o.shortLabel, `${path}.shortLabel`, 10),
    unlockThreshold,
    voterNoun: text(o.voterNoun, `${path}.voterNoun`, 4),
    cardSubtitle: text(o.cardSubtitle, `${path}.cardSubtitle`, 22),
    anonymous: flag(o.anonymous, `${path}.anonymous`),
    tagline: text(o.tagline, `${path}.tagline`, 16),
    tieBreakPriority: priority as number[],
    axes,
    questions,
  };
}

export function parseContent(value: unknown): MirrorContent {
  const root = obj(value, "(root)");

  const scale = list(root.scale, "scale").map((item, i) => {
    const o = obj(item, `scale[${i}]`);
    if (o.value !== SCALE_VALUES[i]) fail(`scale[${i}].value`, `${SCALE_VALUES[i]} 이어야 합니다`);
    return { value: o.value as ScaleValue, label: text(o.label, `scale[${i}].label`, 10) };
  });
  if (scale.length !== SCALE_VALUES.length) fail("scale", `${SCALE_VALUES.length}단계여야 합니다`);

  const modes = obj(root.modes, "modes");
  const grades = obj(root.grades, "grades");

  const testimonies: Testimony[] = uniqueIds(
    list(root.testimonies, "testimonies").map((item, i) => {
      const o = obj(item, `testimonies[${i}]`);
      return {
        id: identifier(o.id, `testimonies[${i}].id`),
        tone: tone(o.tone, `testimonies[${i}].tone`),
        label: text(o.label, `testimonies[${i}].label`, 30),
        ...(o.anonymousOnly === true && { anonymousOnly: true }),
      };
    }),
    "testimonies",
  );

  const realities: Reality[] = uniqueIds(
    list(root.realities, "realities").map((item, i) => {
      const o = obj(item, `realities[${i}]`);
      return {
        id: identifier(o.id, `realities[${i}].id`),
        tone: tone(o.tone, `realities[${i}].tone`),
        label: text(o.label, `realities[${i}].label`, 20),
      };
    }),
    "realities",
  );

  const rebuttalStamps: RebuttalStamp[] = uniqueIds(
    list(root.rebuttalStamps, "rebuttalStamps").map((item, i) => {
      const o = obj(item, `rebuttalStamps[${i}]`);
      return {
        id: identifier(o.id, `rebuttalStamps[${i}].id`),
        label: text(o.label, `rebuttalStamps[${i}].label`, 8),
        color: hexColor(o.color, `rebuttalStamps[${i}].color`),
      };
    }),
    "rebuttalStamps",
  );

  return {
    version: typeof root.version === "number" ? root.version : fail("version", "숫자여야 합니다"),
    scale,
    modes: Object.fromEntries(MODE_IDS.map((id) => [id, parseMode(modes[id], id)])) as MirrorContent["modes"],
    pursuits: parseLabels(root.pursuits, "pursuits", 20),
    realities,
    testimonies,
    rebuttalStamps,
    grades: Object.fromEntries(
      GRADE_IDS.map((id) => {
        const o = obj(grades[id], `grades.${id}`);
        return [
          id,
          {
            title: text(o.title, `grades.${id}.title`, 24),
            color: hexColor(o.color, `grades.${id}.color`),
            comment: text(o.comment, `grades.${id}.comment`, 50),
            ...(o.directComment !== undefined && { directComment: text(o.directComment, `grades.${id}.directComment`, 50) }),
          },
        ];
      }),
    ) as MirrorContent["grades"],
  };
}

export const content: MirrorContent = parseContent(raw);

export function isMode(value: unknown): value is ModeId {
  return (MODE_IDS as readonly unknown[]).includes(value);
}
export function isScaleValue(value: unknown): value is ScaleValue {
  return typeof value === "number" && (SCALE_VALUES as readonly number[]).includes(value);
}
export function isScoreList(value: unknown): value is ScaleValue[] {
  return Array.isArray(value) && value.length === QUESTION_COUNT && value.every(isScaleValue);
}

const byId = <T extends { id: string }>(items: T[]) => new Map(items.map((item) => [item.id, item]));
const pursuitMap = byId(content.pursuits);
const realityMap = byId(content.realities);
const stampMap = byId(content.rebuttalStamps);

export const findPursuit = (id: string) => pursuitMap.get(id);
export const findReality = (id: string) => realityMap.get(id);
/** 도장을 안 찍었으면(null) undefined */
export const findStamp = (id: string | null) => (id === null ? undefined : stampMap.get(id));

/** 처음 골라 두는 도장: 과대평가면 우기고, 거의 맞혔으면 으스대고, 겸손했으면 찍지 않는다. */
export const defaultStampId = (egoGap: number): string | null => (egoGap >= 8 ? "deny" : egoGap > -8 ? "im_right" : null);

/** 그 모드에서 고를 수 있는 증언. */
export const testimoniesFor = (mode: ModeId) => content.testimonies.filter((t) => content.modes[mode].anonymous || !t.anonymousOnly);

/** 크게 써서 줄이 바뀔 때 "센 / 척하는" 처럼 말이 어색하게 끊기지 않게 묶는다. */
export const unbroken = (label: string) => label.replace("센 척", "센\u00a0척");

/** 운영 중 JSON 에서 지운 추구미를 쓰던 방도 열리게 한다. */
export const pursuitLabel = (id: string) => pursuitMap.get(id)?.label ?? "비공개 추구미";
