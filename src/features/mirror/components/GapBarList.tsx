"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { axisMeans, signed } from "../engine";
import { content, QUESTION_COUNT } from "../questions";
import { otherColor } from "../theme";
import type { ModeId } from "../types";
import { Button, SectionTitle } from "./ui";

/** 축마다 내 점수와 남의 점수를 한 줄에 놓고 잇는다. 펼치면 축 아래로 소속 문항이 나온다. */
export function GapBarList({
  title,
  mode,
  self,
  other,
  egoGap,
  selfLabel,
  otherLabel,
}: {
  title: string;
  mode: ModeId;
  /** 문항 10개 점수 */
  self: number[];
  other: number[];
  egoGap: number;
  selfLabel: string;
  otherLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const { axes, questions } = content.modes[mode];
  const [axisSelf, axisOther] = [axisMeans(mode, self), axisMeans(mode, other)];
  const color = otherColor(egoGap).stroke;
  const rows = axes
    .map((label, axis) => ({ label, axis, own: axisSelf[axis]!, seen: axisOther[axis]! }))
    .sort((a, b) => Math.abs(b.own - b.seen) - Math.abs(a.own - a.seen));

  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <ul className="grid gap-5">
        {rows.map(({ label, axis, own, seen }) => (
          <li key={label}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-[15px] font-semibold">{label}</h3>
              <GapText gap={own - seen} />
            </div>
            <Track own={own} seen={seen} color={color} />
            <p className="num mt-2 text-xs text-muted">
              {selfLabel} {own} · {otherLabel} {seen}
            </p>
            {open && (
              <ul className="mt-4 grid gap-5 border-l border-line-strong pl-4">
                {questions.map((q, i) =>
                  q.axisIndex !== axis ? null : (
                    <li key={q.id}>
                      <p className="text-sm leading-relaxed text-pretty text-ink/90">{q.selfText}</p>
                      <Track own={self[i]!} seen={other[i]!} color={color} />
                      <p className="num mt-2 flex justify-between text-xs text-muted">
                        <span>
                          {selfLabel} {self[i]} · {otherLabel} {other[i]}
                        </span>
                        <GapText gap={self[i]! - other[i]!} small />
                      </p>
                    </li>
                  ),
                )}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <Button tone="secondary" className="mt-6" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "5축만 보기" : `${QUESTION_COUNT}문항 자세히 보기`}
        <ChevronDown className={`size-[18px] transition-transform ${open ? "rotate-180" : ""}`} />
      </Button>
    </section>
  );
}

function GapText({ gap, small = false }: { gap: number; small?: boolean }) {
  return (
    <span
      className={`num font-bold ${small ? "text-[13px]" : "text-[15px]"}`}
      style={{ color: gap === 0 ? "var(--color-muted)" : gap > 0 ? "var(--color-lie)" : "var(--color-ok)" }}
    >
      {gap === 0 ? "일치" : signed(gap)}
    </span>
  );
}

function Track({ own, seen, color }: { own: number; seen: number; color: string }) {
  return (
    <div className="relative mx-[7px] mt-3 h-3.5" aria-hidden>
      <span className="absolute inset-x-0 top-1/2 h-px bg-line-strong" />
      {[0, 25, 50, 75, 100].map((tick) => (
        <span key={tick} className="absolute top-1/2 h-1.5 w-px -translate-y-1/2 bg-line-strong" style={{ left: `${tick}%` }} />
      ))}
      <span
        className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full"
        style={{
          left: `${Math.min(own, seen)}%`,
          width: `${Math.abs(own - seen)}%`,
          background: own > seen ? `linear-gradient(90deg, ${color}, var(--color-self))` : `linear-gradient(90deg, var(--color-self), ${color})`,
        }}
      />
      <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-self ring-2 ring-canvas" style={{ left: `${own}%` }} />
      <span
        className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-canvas ${own === seen ? "size-1.5" : "size-3.5"}`}
        style={{ left: `${seen}%`, background: color }}
      />
    </div>
  );
}
