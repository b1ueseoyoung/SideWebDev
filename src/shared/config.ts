export const SITE = {
  name: "거울치료",
  tagline: "내가 우긴 나 vs 남이 본 나",
  description: "내가 우긴 내 모습을 트친·인친·친구·연인이 검증하는 25초 거울치료",
  /** 답하는 데 걸린다고 안내하는 시간 */
  duration: "25초",
} as const;

/** 푸터 외부 링크. 비워 두면 아무것도 나오지 않는다. */
export const FOOTER_LINKS: { label: string; href: string }[] = [];

/** 서버에서 쓰는 사이트 주소. 설정 → Vercel 도메인 → 요청 주소 순. */
export function siteUrl(requestOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (requestOrigin) return requestOrigin;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
