"use client";

import { content } from "../questions";

/** 방 주인의 반박 도장. 고르면 아래 미리보기와 저장되는 카드에 바로 찍힌다. null 은 도장 없음. */
export function StampSelector({ selected, onSelect }: { selected: string | null; onSelect: (id: string | null) => void }) {
  const options = [...content.rebuttalStamps, { id: null, label: "도장 없음", color: null }];
  return (
    <div role="radiogroup" aria-label="반박 도장" className="grid grid-cols-2 gap-2">
      {options.map(({ id, label, color }) => {
        const active = id === selected;
        return (
          <button
            key={id ?? "none"}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              navigator.vibrate?.(10);
              onSelect(id);
            }}
            style={active && color ? { borderColor: color, color, background: `${color}1F` } : undefined}
            className={`min-h-[52px] rounded-2xl border px-4 transition-colors ${
              color ? "text-[17px] font-extrabold tracking-[-0.03em]" : "col-span-2 text-[15px] font-semibold"
            } ${
              active
                ? color
                  ? ""
                  : "border-ink bg-elevated text-ink"
                : `border-line bg-surface hover:border-line-strong hover:bg-elevated ${color ? "text-ink/85" : "text-muted"}`
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
