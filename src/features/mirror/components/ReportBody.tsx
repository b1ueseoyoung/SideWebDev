"use client";

import { modeCopy } from "../copy";
import { OVERRATED_FROM, signed } from "../engine";
import { content, pursuitLabel, unbroken } from "../questions";
import { otherColor } from "../theme";
import type { MirrorReport, ModeId, QuestionGap, RoomView, ScaleValue } from "../types";
import { DualRadarChart } from "./DualRadarChart";
import { GapBarList } from "./GapBarList";
import { Plate } from "./Plate";
import { ScoreBars } from "./ScoreBars";
import { SectionTitle } from "./ui";

/** 성적표 본문. 방 주인과 이미 답한 사람이 같은 것을 본다. */
export function ReportBody({ view, report, selfScores }: { view: RoomView; report: MirrorReport; selfScores: ScaleValue[] }) {
  const { axes, voterNoun: noun } = content.modes[view.mode];
  const copy = modeCopy(view.mode);
  const color = otherColor(report.egoGap).stroke;

  /** "의외로 다정함" 처럼 좋은 말을 들었으면 추구미를 긋지 않는다 */
  const denied = report.topReality?.tone === "roast";
  const score = signed(report.egoGap);
  // 저장용 카드와 같은 자리에 같은 금이 간다
  const crack =
    report.egoGap >= OVERRATED_FROM ? { seed: 11 + (report.biggestDelusion?.index ?? 0) * 17 + report.responseCount, force: report.egoGap / 50 } : null;

  return (
    <div className="grid gap-14">
      <Plate color={report.grade.color} crack={crack} className="-mx-5 px-5 pt-6 pb-6">
        <p className="text-[17px] font-extrabold tracking-[-0.03em]">{view.nickname}님의 자아도취</p>
        <p
          className={`num mt-1 -ml-[0.04em] leading-[0.98] font-extrabold whitespace-nowrap ${
            score.length > 3 ? "text-[clamp(88px,29vw,132px)]" : "text-[clamp(108px,36vw,164px)]"
          }`}
        >
          {score}
          <span className="text-[0.22em]">점</span>
        </p>
        <h2 className="mt-3 text-[25px] leading-[1.2] font-extrabold tracking-[-0.045em] text-balance">{report.grade.title}</h2>
        <p className="mt-2 text-[15px] leading-snug font-bold text-pretty">{report.grade.comment}</p>
        <p className="mt-5 flex items-baseline justify-between border-t-[3px] border-canvas pt-2.5 text-[17px] font-extrabold tracking-[-0.03em]">
          메타인지 <span className="num text-[25px] leading-none">{report.realitySync}%</span>
        </p>
      </Plate>

      <section>
        <p className={`text-[19px] font-bold tracking-[-0.03em] text-[#94A3B8] ${denied ? "line-through decoration-lie decoration-[3px]" : ""}`}>
          <span className={denied ? "sr-only" : ""}>추구미는 </span>
          {pursuitLabel(view.pursuitId)}
        </p>
        <p className="mt-1.5 text-[clamp(30px,9.8vw,42px)] leading-[1.14] font-extrabold tracking-[-0.055em] text-balance">
          <span className="sr-only">현실: </span>
          {unbroken(report.topReality?.label ?? "판독 불가")}
        </p>
        {report.topReality && <p className="mt-2.5 text-[15px] text-muted">{copy.realityPicked(report.topReality.count, report.responseCount)}</p>}
      </section>

      {report.biggestDelusion && <Verdict title="최대 착각" gap={report.biggestDelusion} mode={view.mode} noun={noun} color={color} />}
      {report.hiddenCharm && <Verdict title="나만 몰랐던 장점" gap={report.hiddenCharm} mode={view.mode} noun={noun} color="var(--color-ok)" />}

      <section>
        <SectionTitle>어디서 갈렸을까</SectionTitle>
        <DualRadarChart axes={axes} self={report.axisSelf} other={report.axisAvgOther} egoGap={report.egoGap} otherLabel={copy.otherLabel} />
        <GapBarList mode={view.mode} self={selfScores} other={report.avgOther} egoGap={report.egoGap} selfLabel="나" otherLabel={noun} />
      </section>

      {report.topTestimonies.length > 0 && (
        <section>
          <SectionTitle>{copy.topTestimonies}</SectionTitle>
          <ul className="grid gap-2.5">
            {report.topTestimonies.map((t) => (
              <li key={t.id} className="flex items-end gap-2.5">
                <span
                  className="rounded-[20px] rounded-bl-[3px] px-[18px] py-3 text-[19px] leading-snug font-extrabold tracking-[-0.04em] text-canvas"
                  style={{ background: t.tone === "warm" ? "var(--color-ok)" : "var(--color-lie)" }}
                >
                  {t.label}
                </span>
                {report.responseCount > 1 && <span className="num pb-1 text-[15px] font-semibold whitespace-nowrap">{t.count}명</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** 가장 크게 갈린 문항 하나. 모집 카드에 쓰는 짧은 문장으로 크게 보여 준다. */
function Verdict({ title, gap, mode, noun, color }: { title: string; gap: QuestionGap; mode: ModeId; noun: string; color: string }) {
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <p className="mb-4 text-[19px] leading-snug font-semibold tracking-[-0.03em]">“{content.modes[mode].questions[gap.index]!.cardText}”</p>
      <ScoreBars big own={gap.self} seen={gap.other} color={color} selfLabel="나" otherLabel={noun} />
    </section>
  );
}
