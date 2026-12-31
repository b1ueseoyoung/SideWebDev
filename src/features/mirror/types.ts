export type ModeId = "x" | "insta" | "kakao" | "couple";
export type ScaleValue = 0 | 25 | 50 | 75 | 100;
export type TestimonyTone = "roast" | "warm";
export type GradeId =
  | "terminal"
  | "royal"
  | "shameless"
  | "ai_meta"
  | "humble_like"
  | "basement"
  | "no_self_hate";

/* ───────── 콘텐츠 (questions.json) ───────── */

export interface ScaleStep {
  value: ScaleValue;
  label: string;
}
export interface Question {
  id: string;
  /** 속한 축의 번호 (0~4). 한 축에 문항이 둘씩 있다. */
  axisIndex: number;
  axisLabel: string;
  selfText: string;
  /** 카드와 링크 미리보기에 크게 찍는 한 줄 주장 */
  cardText: string;
  voterText: string;
}
export interface ModeContent {
  id: ModeId;
  label: string;
  shortLabel: string;
  /** 성적표가 열리는 응답 수. 방을 만들 때 저장되므로, 바꿔도 이미 만든 방은 그대로다. */
  unlockThreshold: number;
  /** 화면과 카드에서 답해 준 사람을 부르는 말 */
  voterNoun: string;
  cardSubtitle: string;
  /** false 면 둘만 하는 모드라 익명 안내를 하지 않는다. */
  anonymous: boolean;
  tagline: string;
  tieBreakPriority: number[];
  axes: string[];
  questions: Question[];
}
export interface LabelItem {
  id: string;
  label: string;
}
/** 남이 고른 현실. 놀리는 말(roast)이면 추구미를 부정하는 것이라 취소선을 긋는다. */
export interface Reality extends LabelItem {
  tone: TestimonyTone;
}
export interface Testimony extends LabelItem {
  tone: TestimonyTone;
  /** 누가 답했는지 모를 때만 말이 되는 증언. 연인 모드에서 뺀다. */
  anonymousOnly?: boolean;
}
export interface RebuttalStamp extends LabelItem {
  color: string;
}
export interface GradeText {
  title: string;
  color: string;
  /** {voter} 자리에 모드의 voterNoun 이 들어간다. */
  comment: string;
  /** 익명이 아닌 모드에서 comment 대신 쓴다. */
  directComment?: string;
}
export interface MirrorContent {
  version: number;
  scale: ScaleStep[];
  modes: Record<ModeId, ModeContent>;
  pursuits: LabelItem[];
  realities: Reality[];
  testimonies: Testimony[];
  rebuttalStamps: RebuttalStamp[];
  grades: Record<GradeId, GradeText>;
}

/* ───────── 저장 레코드 ───────── */

export interface RoomRecord {
  id: string;
  shortCode: string;
  ownerTokenHash: string;
  nickname: string;
  mode: ModeId;
  pursuitId: string;
  selfScores: ScaleValue[];
  unlockThreshold: number;
  createdAt: string;
}
export interface ResponseRecord {
  id: string;
  roomId: string;
  voterHash: string;
  scores: ScaleValue[];
  realityId: string;
  testimonyIds: string[];
  note: string | null;
  isHidden: boolean;
  createdAt: string;
}

/* ───────── 리포트 ───────── */

export interface Grade {
  id: GradeId;
  title: string;
  color: string;
  comment: string;
}
export interface QuestionGap {
  index: number;
  id: string;
  axisIndex: number;
  axisLabel: string;
  selfText: string;
  self: number;
  other: number;
  gap: number;
}
export interface NoteView {
  id: string;
  text: string;
  isHidden: boolean;
}
export interface MirrorReport {
  responseCount: number;
  /** 문항 10개 */
  avgOther: number[];
  gap: number[];
  /** 축 5개. 각각 소속 2문항의 평균 */
  axisSelf: number[];
  axisAvgOther: number[];
  axisGap: number[];
  egoGap: number;
  realitySync: number;
  grade: Grade;
  biggestDelusion: QuestionGap | null;
  hiddenCharm: QuestionGap | null;
  topReality: (Reality & { count: number; percent: number }) | null;
  topTestimonies: (Testimony & { count: number })[];
  notes: NoteView[];
}

/* ───────── API ───────── */

export interface TopClaimedQuestion extends Question {
  index: number;
  score: ScaleValue;
}
export interface RoomView {
  shortCode: string;
  nickname: string;
  mode: ModeId;
  pursuitId: string;
  responseCount: number;
  unlockThreshold: number;
  isOwner: boolean;
  hasVoted: boolean;
  topClaimedQuestion: TopClaimedQuestion;
  /** 방 주인이거나 이미 투표한 사람에게만 내려간다. 그 외에는 키 자체가 없다. */
  selfScores?: ScaleValue[];
  report?: MirrorReport | null;
}
export interface CreateRoomResult {
  shortCode: string;
  ownerToken: string;
  shareUrl: string;
  ownerUrl: string;
}
export interface Reveal {
  ownerSelfScores: ScaleValue[];
  voterScores: ScaleValue[];
  diffs: number[];
  biggestShatter: {
    index: number;
    axisLabel: string;
    selfText: string;
    ownerScore: number;
    voterScore: number;
    diff: number;
  };
}
export interface SubmitResponseResult {
  responseCount: number;
  unlockThreshold: number;
  reveal: Reveal;
}
export interface ApiErrorBody {
  error: { code: string; message: string };
}
