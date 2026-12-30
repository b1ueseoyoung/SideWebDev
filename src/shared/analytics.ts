import { track as vercelTrack } from "@vercel/analytics";

export type FunnelEvent =
  | "landing_view"
  | "room_created"
  | "invite_card_saved"
  | "vote_submitted"
  | "report_unlocked_view"
  | "report_card_saved";

type Props = Record<string, string | number | boolean>;

/** Vercel Analytics 와 GA4 에 함께 보낸다. 닉네임·메모·토큰 같은 값은 넣지 않는다. */
export function track(event: FunnelEvent, props: Props = {}) {
  try {
    vercelTrack(event, props);
    (window as Window & { gtag?: (...args: unknown[]) => void }).gtag?.("event", event, props);
  } catch {
    // 통계가 막혀도 화면은 그대로 동작해야 한다.
  }
}
