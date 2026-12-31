/** 색 판 위의 막대 차트. 점수를 누가 줬는지 함께 적고, 아직 없는 점수는 빈 칸으로 둔다. 저장용 모집 카드와 같은 모양이다. */
export function ClaimBars({ rows }: { rows: { label: string; score: number | null }[] }) {
  return (
    <ul className="grid gap-3.5">
      {rows.map(({ label, score }) => (
        <li key={label}>
          <p className="flex items-baseline justify-between gap-3 text-[17px] font-extrabold tracking-[-0.03em]">
            <span className="truncate">{label}</span>
            <span className="num shrink-0 text-[40px] leading-none whitespace-nowrap">
              {score ?? "?"}
              {score !== null && <span className="ml-0.5 text-[18px]">점</span>}
            </span>
          </p>
          <div aria-hidden className={`mt-1.5 h-7 ${score === null ? "border-[2.5px] border-dashed border-canvas" : "bg-canvas/15"}`}>
            {score !== null && <div className="h-full min-w-[3px] bg-canvas" style={{ width: `${score}%` }} />}
          </div>
        </li>
      ))}
    </ul>
  );
}
