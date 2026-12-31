"use client";

import Link from "next/link";
import { Footer } from "@/shared/components/Footer";
import { xIntent } from "@/shared/share";
import { modeCopy } from "../copy";
import { content } from "../questions";
import { votedText } from "../shareText";
import type { Reveal, RoomView } from "../types";
import { GapBarList } from "./GapBarList";
import { ReportBody } from "./ReportBody";
import { revealHeadline, ShatterReveal } from "./ShatterReveal";
import { buttonClass, SectionTitle, TopBar } from "./ui";

/** 답한 사람 화면: 1:1 리빌, 그리고 봉인이 풀렸으면 모두의 성적표까지. */
export function VotedScreen({ view, reveal, fresh, shareUrl }: { view: RoomView; reveal: Reveal | null; fresh: boolean; shareUrl: string }) {
  const copy = modeCopy(view.mode);
  const unlocked = view.responseCount >= view.unlockThreshold;
  const remaining = view.unlockThreshold - view.responseCount;
  const { report, selfScores } = view;
  const headline = reveal ? revealHeadline(view.nickname, reveal) : copy.alreadyVoted;
  const mean = reveal ? Math.round(reveal.diffs.reduce((sum, d) => sum - d, 0) / reveal.diffs.length) : 0;

  return (
    <main className="flex flex-1 flex-col">
      <TopBar />
      <h1 className="pt-4 text-[25px] leading-[1.35] font-extrabold tracking-[-0.035em] text-pretty">{headline}</h1>
      {!fresh && reveal && <p className="mt-2 text-[15px] text-muted">{copy.alreadyVoted}</p>}
      {reveal && (
        <div className="mt-6">
          <ShatterReveal mode={view.mode} nickname={view.nickname} reveal={reveal} play={fresh} />
        </div>
      )}

      <div className="mt-6 grid gap-2.5">
        <Link href="/" className={buttonClass("primary")}>
          나도 거울치료 받기
        </Link>
        {reveal && content.modes[view.mode].anonymous && (
          <a href={xIntent(votedText(view.mode, view.nickname, reveal.biggestShatter), shareUrl)} target="_blank" rel="noreferrer" className={buttonClass("secondary")}>
            깨고 왔다고 X에 올리기
          </a>
        )}
      </div>

      {reveal && (
        <div className="mt-12">
          <SectionTitle>{view.nickname}님 주장이랑 내 답</SectionTitle>
          <GapBarList
            mode={view.mode}
            self={reveal.ownerSelfScores}
            other={reveal.voterScores}
            egoGap={mean}
            selfLabel={view.nickname}
            otherLabel="나"
          />
        </div>
      )}

      {unlocked && report && selfScores ? (
        <section className="mt-16">
          <h2 className="mb-5 text-[25px] leading-tight font-extrabold tracking-[-0.045em]">
            {copy.crowd(report.responseCount)} 본 {view.nickname}님
          </h2>
          <ReportBody view={view} report={report} selfScores={selfScores} />
          {report.notes.length > 0 && (
            <div className="mt-12">
              <SectionTitle>{copy.notes}</SectionTitle>
              <ul className="divide-y divide-line border-y border-line">
                {report.notes.map((note) => (
                  <li key={note.id} className="py-3.5 text-[15px] leading-snug font-medium">
                    {note.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ) : (
        remaining > 0 && (
          <p className="mt-10 text-center text-[15px] text-muted">
            {remaining}명이 더 답하면 {view.nickname}님의 전체 성적표가 열려요.
          </p>
        )
      )}
      <Footer />
    </main>
  );
}
