import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { SITE } from "@/shared/config";

/** 화면 한 장. 휴대폰 폭에 맞추고, 넓은 화면에서는 가운데 기둥으로 선다. */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col px-5 pt-[env(safe-area-inset-top)] sm:border-x sm:border-line">
      {children}
    </div>
  );
}

export function Wordmark() {
  return (
    <Link href="/" className="relative inline-block py-1 text-[17px] leading-none font-extrabold tracking-[-0.03em]">
      {SITE.name}
      <span aria-hidden className="reflect absolute top-[calc(100%-0.28rem)] left-0">
        {SITE.name}
      </span>
    </Link>
  );
}

export function TopBar({ onBack, right }: { onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between">
      {onBack ? (
        <button type="button" onClick={onBack} aria-label="뒤로" className="-ml-3 grid size-11 place-items-center rounded-full text-ink hover:bg-elevated">
          <ArrowLeft className="size-5" />
        </button>
      ) : (
        <Wordmark />
      )}
      {right}
    </header>
  );
}

const TONES = {
  primary: "bg-ink text-canvas hover:bg-white disabled:bg-elevated disabled:text-muted",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-elevated disabled:text-muted",
  /** 되돌리기 어려운 동작 */
  danger: "border border-line-strong bg-surface text-lie hover:bg-elevated",
  quiet: "text-muted hover:text-ink",
} as const;

export const buttonClass = (tone: keyof typeof TONES = "primary") =>
  `inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-[16px] font-bold transition-[background-color,color,transform] active:scale-[0.985] disabled:active:scale-100 ${TONES[tone]}`;

export function Button({ tone = "primary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof TONES }) {
  return <button type="button" {...props} className={`${buttonClass(tone)} ${className}`} />;
}

/** 화면 아래에 붙는 동작 줄. 긴 목록을 넘겨도 늘 손에 닿는다. */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 mt-auto bg-gradient-to-t from-canvas from-70% to-transparent px-5 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {children}
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mb-3 text-center text-sm font-medium text-warn">
      {children}
    </p>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-[23px] leading-tight font-extrabold tracking-[-0.045em]">{children}</h2>
      {right}
    </div>
  );
}
