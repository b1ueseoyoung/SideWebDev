"use client";

import { modeCopy } from "../copy";
import { signed } from "../engine";
import { content, pursuitLabel } from "../questions";
import { otherColor } from "../theme";
import type { MirrorReport, QuestionGap, RoomView, ScaleValue } from "../types";
import { DualRadarChart } from "./DualRadarChart";
import { GapBarList } from "./GapBarList";
import { SectionTitle } from "./ui";

/** 성적표 본문. 방 주인과 이미 답한 사람이 같은 것을 본다. */
export function ReportBody({ view, report, selfScores }: { view: RoomView; report: MirrorReport; selfScores: ScaleValue[] }) {
  const { axes, voterNoun: noun } = content.modes[view.mode];
  const copy = modeCopy(view.mode);
  const color = otherColor(report.egoGap).stroke;

  return (
    <div className="grid gap-12">
      <section>
        <p className="text-sm font-semibold text-muted">자아도취 지수</p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <p className="num text-[92px] leading-[0.95] font-extrabold" style={{ color: report.grade.color }}>
            {signed(report.egoGap)}
          </p>
          <div className="pb-2 text-right">
            <p className="text-[13px] font-medium text-muted">메타인지</p>
            <p className="num text-[30px] leading-tight font-bold">{report.realitySync}%</p>
          </div>
        </div>
        <h2 className="mt-4 text-[23px] leading-snug font-extrabold tracking-[-0.03em]" style={{ color: report.grade.color }}>
          {report.grade.title}
        </h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-ink/85">{report.grade.comment}</p>
      </section>

      <section>
        <p className="text-[13px] font-semibold text-self">추구미</p>
        <p className="mt-1 text-[23px] leading-snug font-extrabold tracking-[-0.035em]">{pursuitLabel(view.pursuitId)}</p>
        <div className="glass-line my-3" />
        <p className="text-[23px] leading-snug font-extrabold tracking-[-0.035em]" style={{ color }}>
          {report.topReality?.label ?? "판독 불가"}
        </p>
        <p className="mt-1 text-[13px] font-semibold" style={{ color }}>
          현실 {report.topReality && <span className="font-medium text-muted">{copy.realityPicked(report.topReality.count, report.responseCount)}</span>}
        </p>
      </section>

      <section>
        <SectionTitle>내 생각 vs {noun} 생각</SectionTitle>
        <DualRadarChart axes={axes} self={report.axisSelf} other={report.axisAvgOther} egoGap={report.egoGap} otherLabel={copy.otherLabel} />
      </section>

      {(report.biggestDelusion || report.hiddenCharm) && (
        <section className="grid gap-7">
          {report.biggestDelusion && <Verdict title="최대 착각" gap={report.biggestDelusion} noun={noun} tone="var(--color-lie)" />}
          {report.hiddenCharm && <Verdict title="나만 몰랐던 장점" gap={report.hiddenCharm} noun={noun} tone="var(--color-ok)" />}
        </section>
      )}

      <GapBarList title="어디서 갈렸을까" mode={view.mode} self={selfScores} other={report.avgOther} egoGap={report.egoGap} selfLabel="나" otherLabel={noun} />

      {report.topTestimonies.length > 0 && (
        <section>
          <SectionTitle>{copy.topTestimonies}</SectionTitle>
          <ul className="grid gap-2.5">
            {report.topTestimonies.map((t) => (
              <li key={t.id} className="flex items-end gap-2.5">
                <span className="rounded-[22px] rounded-bl-[6px] border border-line bg-elevated px-5 py-3.5 text-[17px] leading-snug font-bold">{t.label}</span>
                {report.responseCount > 1 && <span className="num pb-1 text-sm whitespace-nowrap text-muted">{t.count}명</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Verdict({ title, gap, noun, tone }: { title: string; gap: QuestionGap; noun: string; tone: string }) {
  return (
    <div>
      <h3 className="text-sm font-semibold" style={{ color: tone }}>
        {title}: {gap.axisLabel}
      </h3>
      <p className="mt-1.5 text-[17px] leading-relaxed font-semibold">“{gap.selfText}”</p>
      <p className="mt-2 text-[15px] text-muted">
        본인 <b className="num font-bold text-self">{gap.self}%</b> vs {noun} <b className="num font-bold" style={{ color: tone }}>{gap.other}%</b>
      </p>
    </div>
  );
}
