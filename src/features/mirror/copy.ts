/** 모드마다 달라지는 안내 문구. 익명으로 여럿이 답하는 세 모드와, 둘만 하는 연인 모드로 갈린다. */
import { SITE } from "@/shared/config";
import { content } from "./questions";
import type { ModeId } from "./types";

type ShareAction = "x" | "link" | "save";

export interface ModeCopy {
  /** 거울치료 방식과 공개 조건 한 줄 */
  rule: string;
  waiting: string;
  answered: (count: number) => string;
  inviteTitle: string;
  /** 모집 버튼. 맨 앞이 그 채널에서 가장 많이 쓸 동작이다. */
  inviteActions: readonly ShareAction[];
  shareNudge: string;
  voteButton: string;
  voteNote: (count: number, nickname: string) => string;
  alreadyVoted: string;
  testimonyTitle: string;
  testimonyHint: string;
  testimonySubmit: string;
  /** 모집 카드와 미리보기 이미지의 버튼 모양 문구 */
  cardCta: string;
  titleTail: string;
  doneBadge: (count: number) => string;
  /** "트친 3명이" */
  crowd: (count: number) => string;
  realityPicked: (count: number, total: number) => string;
  /** 차트 범례에서 남의 점수를 부르는 말 */
  otherLabel: string;
  topTestimonies: string;
  notes: string;
}

/** 받침에 맞춰 이/가를 붙인다. */
export const withSubject = (noun: string) => `${noun}${(noun.charCodeAt(noun.length - 1) - 0xac00) % 28 > 0 ? "이" : "가"}`;

const INVITE_ACTIONS: Record<ModeId, readonly ShareAction[]> = {
  x: ["x", "link", "save"],
  insta: ["save", "link", "x"],
  kakao: ["link", "save", "x"],
  couple: ["link", "save"],
};

function build(mode: ModeId): ModeCopy {
  const { anonymous, tagline, unlockThreshold, voterNoun: noun } = content.modes[mode];
  const crowd = (count: number) => `${noun} ${count}명이`;
  const picked = (count: number, total: number) => `${total}명 중 ${count}명이 고름`;
  const inviteActions = INVITE_ACTIONS[mode];

  if (!anonymous) {
    const rule = `${tagline} (${noun} 완료 즉시 공개)`;
    return {
      rule,
      waiting: `이제 ${noun}에게 보내기만 하면 돼요.`,
      // 링크가 새서 여럿이 답했을 때는 사람 수를 그대로 알린다
      answered: (count) => (count === 1 ? `${withSubject(noun)} 답했어요.` : `${count}명이 답했어요.`),
      inviteTitle: `${noun}에게 보내기`,
      inviteActions,
      shareNudge: "동의해? 1:1이니까 직구로 답해줘",
      voteButton: `${SITE.duration} 거울치료 해주기`,
      voteNote: () => rule,
      alreadyVoted: "이미 이 커플 거울치료에 참여했어요!",
      testimonyTitle: "직구로 증언 남기기",
      testimonyHint: "하나는 꼭, 많으면 두 개까지. 답하면 바로 같이 볼 수 있어요.",
      testimonySubmit: "직구로 거울 비춰주기",
      cardCta: `${SITE.duration} 1:1 거울치료`,
      titleTail: tagline,
      doneBadge: (count) => (count === 1 ? `${noun} 증언 완료` : `${count}명 증언 완료`),
      crowd: (count) => (count === 1 ? withSubject(noun) : crowd(count)),
      realityPicked: (count, total) => (total === 1 ? `${withSubject(noun)} 고름` : picked(count, total)),
      otherLabel: noun,
      topTestimonies: `${noun}의 증언`,
      notes: `${noun}의 한마디`,
    };
  }

  return {
    rule: `${tagline} (${unlockThreshold}명 모이면 공개)`,
    waiting: `이제 비춰줄 ${noun}만 있으면 돼요.`,
    answered: (count) => `${count}명이 증언했어요.`,
    inviteTitle: "이 카드로 시비 걸기",
    inviteActions,
    shareNudge: "동의함? 익명이라 솔직해도 됨",
    voteButton: `${SITE.duration} ${tagline} 해주기`,
    voteNote: (count, nickname) => `${count > 0 ? `벌써 ${count}명이 비춰주고 갔어요. ` : ""}누가 답했는지는 ${nickname}님도 몰라요.`,
    alreadyVoted: "이미 이 친구 거울치료에 참여했어요!",
    testimonyTitle: "익명으로 증언 남기기",
    testimonyHint: "하나는 꼭, 많으면 두 개까지. 누가 골랐는지는 안 나와요.",
    testimonySubmit: "익명으로 거울 비춰주기",
    cardCta: `${SITE.duration} ${tagline}`,
    titleTail: `${SITE.duration} ${tagline}`,
    doneBadge: (count) => `${count}명 증언 완료`,
    crowd,
    realityPicked: picked,
    otherLabel: `${noun} 평균`,
    topTestimonies: "가장 많이 나온 증언",
    notes: "익명 한마디",
  };
}

const copies: Record<ModeId, ModeCopy> = { x: build("x"), insta: build("insta"), kakao: build("kakao"), couple: build("couple") };

export const modeCopy = (mode: ModeId) => copies[mode];
