"use client";

import { Check } from "lucide-react";
import type { LabelItem } from "../types";

/** 추구미 / 현실 / 증언 고르기. 증언은 말풍선 모양, 나머지는 2열 카드. */
export function ChoiceGrid({
  items,
  selected,
  onToggle,
  name,
  variant = "card",
  accent = "self",
  full = false,
}: {
  items: LabelItem[];
  selected: readonly string[];
  onToggle: (id: string) => void;
  name: string;
  variant?: "card" | "bubble";
  accent?: "self" | "lie";
  /** 더 고를 수 없으면 true. 이미 고른 것은 뺄 수 있다. */
  full?: boolean;
}) {
  const on = accent === "self" ? "border-self bg-self/15 text-ink" : "border-lie bg-lie/15 text-ink";
  const mark = accent === "self" ? "bg-self" : "bg-lie";
  return (
    <div role="group" aria-label={name} className={variant === "card" ? "grid grid-cols-2 gap-2.5" : "flex flex-wrap gap-2"}>
      {items.map((item) => {
        const active = selected.includes(item.id);
        const shape =
          variant === "card"
            ? "min-h-[76px] rounded-2xl px-4 py-3.5 text-[15px] leading-snug font-semibold text-balance"
            : "min-h-11 rounded-[20px] rounded-bl-[5px] px-4 py-2.5 text-[15px] leading-snug font-medium";
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            aria-disabled={full && !active}
            onClick={() => (active || !full ? onToggle(item.id) : undefined)}
            className={`relative border text-left transition-colors ${shape} ${
              active ? on : `border-line bg-surface text-ink/90 ${full ? "opacity-45" : "hover:border-line-strong hover:bg-elevated"}`
            }`}
          >
            {item.label}
            {active && variant === "card" && (
              <span className={`absolute right-2.5 bottom-2.5 grid size-5 place-items-center rounded-full text-canvas ${mark}`}>
                <Check className="size-3.5" strokeWidth={3.2} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
