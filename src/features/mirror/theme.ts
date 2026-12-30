/** 색 토큰. globals.css 의 @theme 과 같은 값이며 SVG·Canvas·OG 가 함께 쓴다. */
import { OVERRATED_FROM } from "./engine";

export const COLOR = {
  canvas: "#0B0C10",
  surface: "#14161D",
  elevated: "#1C1F28",
  line: "rgba(255,255,255,0.08)",
  ink: "#F5F7FA",
  muted: "#8B92A5",
  self: "#38BDF8",
  selfFill: "rgba(56,189,248,0.22)",
  lie: "#FF3B5C",
  lieFill: "rgba(255,59,92,0.24)",
  ok: "#00E5A0",
  okFill: "rgba(0,229,160,0.22)",
  warn: "#FFB020",
  /** 카드와 OG 의 색 판에 간 금. 글자 뒤에서 은은하게만 보인다. */
  crack: "rgba(17, 17, 19, 0.22)",
} as const;

/** 남이 본 나의 색: 과대평가면 코랄, 아니면 민트. */
export const otherColor = (egoGap: number) =>
  egoGap >= OVERRATED_FROM ? { stroke: COLOR.lie, fill: COLOR.lieFill } : { stroke: COLOR.ok, fill: COLOR.okFill };

export const FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
