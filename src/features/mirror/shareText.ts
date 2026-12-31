/** X 와 공유 창에 실리는 글. 숫자와 등급은 함께 붙는 미리보기 이미지가 보여 주므로 여기서는 말만 짧게 건다. */
import { signed } from "./engine";
import { content, findStamp, pursuitLabel } from "./questions";
import type { MirrorReport, ModeId, Reveal } from "./types";

const claimOf = (mode: ModeId, index: number) => content.modes[mode].questions[index]!.cardText;

/** 방 주인이 모집할 때. 자신 있게 매긴 문항이 없으면 문항 대신 그냥 물어본다. */
export function inviteText(mode: ModeId, claim: { index: number; score: number }): string {
  const { anonymous } = content.modes[mode];
  if (claim.score < 75) return anonymous ? "나 어떤 사람인지 익명으로 팩폭 받음" : "나 연애할 때 어떤지 솔직하게 답해줘";
  const said = claimOf(mode, claim.index);
  const boast = said.startsWith("내 ") ? said : `나 ${said}`; // "나 내 탐라에선" 이 되지 않게
  return `${boast}\n${anonymous ? "이의 있으면 익명으로 반박 ㄱㄱ" : "인정하는지 솔직하게 답해줘"}`;
}

/** 방 주인이 성적표를 올릴 때. 마지막 줄은 고른 반박 도장이다. */
export function resultText(pursuitId: string, report: Pick<MirrorReport, "egoGap" | "topReality">, stampId: string | null): string {
  const verdict = report.topReality
    ? `추구미: ${pursuitLabel(pursuitId)}\n도달가능미: ${report.topReality.label}`
    : `거울치료 받았는데 자아도취 ${signed(report.egoGap)}점 나옴`;
  const stamp = findStamp(stampId);
  return stamp ? `${verdict}\n\n${stamp.label}` : verdict;
}

/** 답한 사람이 올릴 때 */
export function votedText(mode: ModeId, nickname: string, { index, voterScore }: Reveal["biggestShatter"]): string {
  return `${nickname}님: ${claimOf(mode, index)}\n나: ${voterScore}점 드립니다`;
}
