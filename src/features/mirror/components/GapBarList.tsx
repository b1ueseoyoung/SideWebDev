import { content } from "../questions";
import type { ModeId } from "../types";
import { ScoreBars } from "./ScoreBars";

/** 문항마다 내 점수와 남의 점수를 막대로 견준다. 많이 갈린 문항이 위로 온다. */
export function GapBarList({
  mode,
  self,
  other,
  selfLabel,
  otherLabel,
}: {
  mode: ModeId;
  /** 문항 10개 점수 */
  self: number[];
  other: number[];
  selfLabel: string;
  otherLabel: string;
}) {
  const { questions } = content.modes[mode];
  const rows = questions
    .map((q, index) => {
      const own = self[index]!;
      const seen = other[index]!;
      return { id: q.id, label: q.cardText, own, seen, gap: own - seen, index };
    })
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap) || b.gap - a.gap || a.index - b.index);

  return (
    <ul className="grid gap-5">
      {rows.map(({ id, label, own, seen, gap }) => {
        const barColor = gap > 0 ? "var(--color-lie)" : "var(--color-ok)";
        const badgeColor = gap > 0 ? "text-lie" : gap < 0 ? "text-ok" : "text-muted";
        return (
          <li key={id}>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h3 className="text-[16px] leading-snug font-extrabold tracking-[-0.03em]">{label}</h3>
              <p className={`num shrink-0 text-[13px] font-bold ${badgeColor}`}>{gapText(gap)}</p>
            </div>
            <ScoreBars own={own} seen={seen} color={barColor} selfLabel={selfLabel} otherLabel={otherLabel} />
          </li>
        );
      })}
    </ul>
  );
}

const gapText = (gap: number) => (gap === 0 ? "똑같음" : gap > 0 ? `${gap}점 깎임` : `${-gap}점 더 받음`);
