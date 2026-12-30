"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { copyText } from "@/shared/share";
import { buttonClass } from "./ui";

export function CopyButton({
  text,
  label,
  tone = "secondary",
  className,
}: {
  text: string;
  label: string;
  tone?: "primary" | "secondary";
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    setState((await copyText(text)) ? "done" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2200);
  };

  return (
    <div className={className}>
      <button type="button" onClick={copy} className={buttonClass(tone)}>
        {state === "done" ? <Check className="size-[18px]" /> : <Copy className="size-[18px]" />}
        <span aria-live="polite">{state === "done" ? "복사됨" : label}</span>
      </button>
      {state === "failed" && (
        <input
          readOnly
          value={text}
          aria-label={label}
          onFocus={(e) => e.currentTarget.select()}
          className="mt-2 w-full rounded-xl border border-line-strong bg-canvas px-3 py-3 text-base text-ink"
        />
      )}
    </div>
  );
}
