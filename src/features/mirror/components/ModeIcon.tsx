import type { ReactNode } from "react";
import type { ModeId } from "../types";

const ICONS: Record<ModeId, { background: string; mark: ReactNode }> = {
  x: {
    background: "#000000",
    mark: (
      <path
        fill="#FFFFFF"
        transform="translate(5 5) scale(.5833)"
        d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
      />
    ),
  },
  insta: {
    background: "url(#insta-glow)",
    mark: (
      <>
        <defs>
          <radialGradient id="insta-glow" cx="0.28" cy="1.06" r="1.15">
            <stop offset="0" stopColor="#FFDD55" />
            <stop offset="0.28" stopColor="#FF7A3D" />
            <stop offset="0.55" stopColor="#F0306B" />
            <stop offset="0.8" stopColor="#C137B4" />
            <stop offset="1" stopColor="#5B51D8" />
          </radialGradient>
        </defs>
        <g fill="none" stroke="#FFFFFF" strokeWidth="1.7">
          <rect x="5" y="5" width="14" height="14" rx="4.2" />
          <circle cx="12" cy="12" r="3.3" />
        </g>
        <circle cx="16.1" cy="7.9" r="1.05" fill="#FFFFFF" />
      </>
    ),
  },
  kakao: {
    background: "#FEE500",
    mark: (
      <path
        fill="#191600"
        d="M12 5.2c-4.3 0-7.8 2.7-7.8 6.1 0 2.2 1.5 4.1 3.7 5.2l-.8 2.9c-.1.3.2.5.5.3l3.4-2.3 1 .1c4.3 0 7.8-2.8 7.8-6.2s-3.5-6.1-7.8-6.1z"
      />
    ),
  },
  couple: {
    background: "#FF3B5C",
    mark: <path fill="#FFFFFF" d="M12 18.8s-7-4.1-7-9a3.85 3.85 0 0 1 7-2.2 3.85 3.85 0 0 1 7 2.2c0 4.9-7 9-7 9z" />,
  },
};

/** 모드 이름 앞에 붙는 앱 아이콘. 이름이 바로 옆에 있으므로 화면 낭독기는 건너뛴다. */
export function ModeIcon({ mode }: { mode: ModeId }) {
  const { background, mark } = ICONS[mode];
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-[22px] shrink-0">
      <rect x="0.5" y="0.5" width="23" height="23" rx="6.5" fill={background} stroke="rgba(255,255,255,0.22)" />
      {mark}
    </svg>
  );
}
