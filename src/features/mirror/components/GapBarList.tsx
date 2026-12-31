"use client";

import { useState } from "react";
import { axisMeans } from "../engine";
import { content, QUESTION_COUNT } from "../questions";
import { otherColor } from "../theme";
import type { ModeId } from "../types";
import { ScoreBars } from "./ScoreBars";

/** 축마다 내 점수와 남의 점수를 막대로 견준다. 많이 갈린 축이 위로 온다. 펼치면 축 아래로 소속 문항이 나온다. */
export function GapBarList({
  mode,
  self,
  other,
  egoGap,
  selfLabel,
  otherLabel,
}: {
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
    <>
      <ul className="grid gap-6">
        {rows.map(({ label, axis, own, seen }) => (
          <li key={label}>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h3 className="text-[17px] font-extrabold tracking-[-0.035em]">{label}</h3>
              <p className="num text-[14px] font-semibold text-muted">{gapText(own - seen)}</p>
            </div>
            <ScoreBars own={own} seen={seen} color={color} selfLabel={selfLabel} otherLabel={otherLabel} />
            {open && (
              <ul className="mt-5 grid gap-5 pl-4">
                {questions.map((q, i) =>
                  q.axisIndex !== axis ? null : (
                    <li key={q.id}>
                      <p className="mb-2 text-sm leading-relaxed text-pretty text-ink/90">{q.selfText}</p>
                      <ScoreBars own={self[i]!} seen={other[i]!} color={color} selfLabel={selfLabel} otherLabel={otherLabel} />
                    </li>
                  ),
                )}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="mt-5 flex min-h-11 items-center gap-1 text-[15px] font-bold underline decoration-2 underline-offset-[5px]"
      >
        {open ? "문항 접기" : `${QUESTION_COUNT}문항 자세히 보기`}
      </button>
    </>
  );
}

const gapText = (gap: number) => (gap === 0 ? "똑같음" : `${Math.abs(gap)}점 차이`);
