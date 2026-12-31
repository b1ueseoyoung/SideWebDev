/** 본인 점수와 남의 점수를 위아래 막대로 견준다. 막대 길이가 곧 점수다. */
export function ScoreBars({
  own,
  seen,
  color,
  selfLabel,
  otherLabel,
  big = false,
}: {
  own: number;
  seen: number;
  /** 남의 점수 막대 색 */
  color: string;
  selfLabel: string;
  otherLabel: string;
  big?: boolean;
}) {
  const rows = [
    { label: selfLabel, score: own, fill: "var(--color-self)" },
    { label: otherLabel, score: seen, fill: color },
  ];
  return (
    <dl className={`grid grid-cols-[auto_1fr] items-center gap-x-3 ${big ? "gap-y-2" : "gap-y-1"}`}>
      {rows.map(({ label, score, fill }, i) => (
        <div key={i} className="contents">
          <dt className={`max-w-[5.5rem] truncate font-semibold ${big ? "text-[15px]" : "text-[13px] text-muted"}`}>{label}</dt>
          <dd className={`flex items-center ${big ? "pr-16" : "pr-11"}`}>
            <span className={`min-w-[3px] shrink-0 ${big ? "h-9" : "h-3.5"}`} style={{ width: `${score}%`, background: fill }} />
            <span className={`num w-0 pl-2 font-extrabold whitespace-nowrap ${big ? "text-[22px]" : "text-[14px]"}`}>{score}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
