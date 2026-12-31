import type { ReactNode } from "react";
import type { ModeId } from "../types";

const LOGOS: Record<Exclude<ModeId, "couple">, ReactNode> = {
  x: (
    <path
      fill="currentColor"
      d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
    />
  ),
  insta: (
    <g transform="translate(1.2 1.2) scale(.9)">
      <g fill="none" stroke="currentColor" strokeWidth="2.16">
        <rect x="1.08" y="1.08" width="21.84" height="21.84" rx="5.95" />
        <circle cx="12" cy="12" r="5.08" />
      </g>
      <circle cx="18.41" cy="5.59" r="1.44" fill="currentColor" />
    </g>
  ),
  kakao: (
    <path
      fill="currentColor"
      transform="translate(-1.2 -1.35) scale(1.1)"
      d="M12 18.75c-.591 0-1.17-.041-1.732-.12-.562.396-3.813 2.679-4.12 2.722 0 0-.125.049-.232-.014s-.088-.229-.088-.229c.032-.22.843-3.018.992-3.533-2.745-1.36-4.57-3.769-4.57-6.513 0-4.246 4.365-7.688 9.75-7.688s9.75 3.442 9.75 7.688c0 4.245-4.365 7.687-9.75 7.687z"
    />
  ),
};

/** 모드 앞에 붙는 한 가지 색 로고. 앱이 없는 연인 모드는 1:1 이라고 쓴다. 이름이 바로 옆에 있어 화면 낭독기는 건너뛴다. */
export function ModeIcon({ mode }: { mode: ModeId }) {
  if (mode === "couple") {
    return (
      <span aria-hidden className="num w-7 shrink-0 text-center text-[20px] leading-none font-extrabold whitespace-nowrap">
        1:1
      </span>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-7 shrink-0">
      {LOGOS[mode]}
    </svg>
  );
}
