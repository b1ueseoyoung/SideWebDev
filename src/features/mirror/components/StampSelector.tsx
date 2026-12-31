"use client";

import { content } from "../questions";
import { COLOR } from "../theme";

/** 방 주인의 반박 도장. 고르면 아래 미리보기와 저장되는 카드에 바로 찍힌다. null 은 도장 없음. */
export function StampSelector({ selected, onSelect }: { selected: string | null; onSelect: (id: string | null) => void }) {
  const pick = (id: string | null) => {
    navigator.vibrate?.(10);
    onSelect(id);
  };
  return (
    <div role="radiogroup" aria-label="반박 도장">
      <div className="grid grid-cols-2 gap-x-4 gap-y-4 px-1">
        {content.rebuttalStamps.map(({ id, label, color }, i) => {
          const active = id === selected;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => pick(id)}
              style={{ borderColor: color, color: active ? COLOR.canvas : color, background: active ? color : undefined, rotate: `${i % 2 === 0 ? -3 : 2}deg` }}
              className="min-h-[60px] rounded-lg border-4 px-2 whitespace-nowrap text-[clamp(18px,5.4vw,23px)] leading-none font-black tracking-[-0.045em] transition-colors"
            >
              {label}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        role="radio"
        aria-checked={selected === null}
        onClick={() => pick(null)}
        className={`mt-4 min-h-11 text-[15px] font-bold underline underline-offset-[5px] ${selected === null ? "text-ink decoration-2" : "text-muted decoration-1 hover:text-ink"}`}
      >
        {selected === null ? "도장 안 찍음" : "도장 빼기"}
      </button>
    </div>
  );
}
