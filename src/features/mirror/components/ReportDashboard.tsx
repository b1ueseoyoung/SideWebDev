"use client";

import { ChevronDown, Eye, EyeOff, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { track } from "@/shared/analytics";
import { Footer } from "@/shared/components/Footer";
import { xIntent } from "@/shared/share";
import type { InviteCard, ReportCard } from "../cardRenderer";
import { errorMessage, setNoteHidden } from "../client";
import { modeCopy } from "../copy";
import { signed } from "../engine";
import { content, defaultStampId, findStamp, pursuitLabel } from "../questions";
import type { MirrorReport, NoteView, RoomView } from "../types";
import { CardShareModal } from "./CardShareModal";
import { CopyButton } from "./CopyButton";
import { LeaveOwnerDialog } from "./LeaveOwnerDialog";
import { ReportBody } from "./ReportBody";
import { StampSelector } from "./StampSelector";
import { Button, buttonClass, Notice, SectionTitle, TopBar } from "./ui";
import { useCardImage } from "./useCardImage";

/** 방 주인 화면: 대기 → 흐림(미리 열기) → 봉인 해제 → 도장 찍고 저장. */
export function ReportDashboard({
  view,
  ownerToken,
  shareUrl,
  onRefresh,
  onLeaveOwner,
}: {
  view: RoomView;
  ownerToken: string;
  shareUrl: string;
  onRefresh: () => Promise<void>;
  onLeaveOwner: () => void;
}) {
  const [peek, setPeek] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const ownerUrl = `${shareUrl}?key=${ownerToken}`;
  const copy = modeCopy(view.mode);
  const { responseCount, unlockThreshold, report, selfScores } = view;
  const unlocked = responseCount >= unlockThreshold;
  const tracked = useRef(false);

  useEffect(() => {
    if (!unlocked || tracked.current) return;
    tracked.current = true;
    track("report_unlocked_view", { mode: view.mode, responses: responseCount });
  }, [unlocked, view.mode, responseCount]);

  // 공유하러 나갔다 돌아오면 새 응답을 바로 보여 준다.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void onRefresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [onRefresh]);

  const refresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  };

  return (
    <main className="flex flex-1 flex-col">
      <TopBar
        right={
          <button type="button" onClick={refresh} disabled={refreshing} className="-mr-2 flex min-h-11 items-center gap-1.5 px-2 text-sm font-medium text-muted hover:text-ink">
            <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
            새로고침
          </button>
        }
      />

      <section aria-live="polite" className="pt-4">
        <h1 className="text-[25px] leading-[1.35] font-extrabold tracking-[-0.035em]">
          {responseCount === 0 && (
            <>
              {view.nickname}님의 거울이 열렸어요.
              <br />
              {copy.waiting}
            </>
          )}
          {responseCount > 0 && !unlocked && (
            <>
              {responseCount}명이 비춰주고 갔어요.
              <br />
              {unlockThreshold - responseCount}명만 더 오면 열려요.
            </>
          )}
          {unlocked && (
            <>
              {copy.answered(responseCount)}
              <br />
              마음의 준비는 됐죠?
            </>
          )}
        </h1>
        {!unlocked && <p className="mt-2 text-[15px] text-muted">{copy.rule}</p>}
        {!unlocked && unlockThreshold > 1 && (
          <div className="mt-5 flex gap-1.5" aria-hidden>
            {Array.from({ length: unlockThreshold }, (_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i < responseCount ? "bg-warn" : "bg-elevated"}`} />
            ))}
          </div>
        )}
      </section>

      {!unlocked && <InviteSection view={view} shareUrl={shareUrl} />}

      {report && selfScores && (
        <div className="mt-12">
          {!unlocked && (
            <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-warn/35 px-5 py-4">
              <p className="text-[15px] leading-snug font-semibold">{peek ? "아직 표본이 적어요. 재미로만!" : "성적표는 봉인 중"}</p>
              <button type="button" onClick={() => setPeek(!peek)} aria-pressed={peek} className="min-h-11 shrink-0 text-[15px] font-bold text-warn">
                {peek ? "다시 가리기" : "미리 열기"}
              </button>
            </div>
          )}
          <div className={unlocked || peek ? "" : "pointer-events-none max-h-[520px] overflow-hidden blur-md select-none [mask-image:linear-gradient(#000_55%,transparent)]"} inert={!(unlocked || peek)}>
            <ReportBody view={view} report={report} selfScores={selfScores} />
            <Notes title={copy.notes} code={view.shortCode} notes={report.notes} ownerToken={ownerToken} onChanged={onRefresh} />
          </div>
          {(unlocked || peek) && <StampSection view={view} report={report} shareUrl={shareUrl} />}
        </div>
      )}

      {unlocked && content.modes[view.mode].anonymous && <InviteSection view={view} shareUrl={shareUrl} />}

      <OwnerLinkBackup url={ownerUrl} />

      <button
        type="button"
        onClick={() => setLeaving(true)}
        className="mt-4 self-center px-3 py-2 text-[13px] font-medium text-muted underline underline-offset-4 hover:text-ink"
      >
        내가 만든 거울이 아닌가요? 방문자로 답하기
      </button>
      {leaving && <LeaveOwnerDialog ownerUrl={ownerUrl} onClose={() => setLeaving(false)} onConfirm={onLeaveOwner} />}

      <Footer />
    </main>
  );
}

function OwnerLinkBackup({ url }: { url: string }) {
  const [open, setOpen] = useState(false);
  return (
    <aside className="mt-12 rounded-2xl border border-line bg-surface">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-14 w-full items-center justify-between gap-3 px-5 py-4 text-left text-[14px] font-semibold text-muted hover:text-ink"
      >
        <span>다른 기기에서도 내 성적표 보기 (나만 보관)</span>
        <ChevronDown className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="border-t border-line px-5 pt-4 pb-5">
          <p className="text-[14px] leading-relaxed text-ink/90">
            <b className="font-bold text-warn">이 링크를 남에게 보내면 상대방도 주인 화면을 보게 돼요.</b> 꼭 나에게만(카톡 나와의 채팅·메모장) 보관하세요!
          </p>
          <CopyButton tone="secondary" className="mt-4" text={url} label="나만 보는 관리 링크 복사 (공유 금지)" />
        </div>
      )}
    </aside>
  );
}

function CardPreview({ card, label, onOpen }: { card: ReturnType<typeof useCardImage>; label: string; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} disabled={!card.image} aria-label={label} className="mx-auto block aspect-[4/5] w-full max-w-[320px] overflow-hidden rounded-2xl border border-line-strong bg-surface">
      {card.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={card.image.dataUrl} alt={label} className="size-full" />
      ) : (
        <span className="grid size-full place-items-center text-sm text-muted">{card.failed ? "카드를 그리지 못했어요" : "카드 그리는 중"}</span>
      )}
    </button>
  );
}

function InviteSection({ view, shareUrl }: { view: RoomView; shareUrl: string }) {
  const [open, setOpen] = useState(false);
  const claim = view.topClaimedQuestion;
  const input: InviteCard = {
    kind: "invite",
    nickname: view.nickname,
    mode: view.mode,
    pursuitId: view.pursuitId,
    claimIndex: claim.index,
    claimScore: claim.score,
    host: new URL(shareUrl).host,
  };
  const card = useCardImage(input);
  const copy = modeCopy(view.mode);
  const text = `나는 "${claim.selfText}" ${claim.score}%라고 생각하는데 ${copy.shareNudge}`;
  const [main, ...rest] = copy.inviteActions.map((action, i) => {
    const tone = i === 0 ? "primary" : "secondary";
    if (action === "link") {
      return <CopyButton key={action} tone={tone} text={shareUrl} label={`${content.modes[view.mode].voterNoun}에게 보낼 링크 복사`} />;
    }
    if (action === "save") {
      return (
        <Button key={action} tone={tone} disabled={!card.image} onClick={() => setOpen(true)}>
          카드 저장
        </Button>
      );
    }
    return (
      <a key={action} href={xIntent(text, shareUrl)} target="_blank" rel="noreferrer" className={buttonClass(tone)}>
        X에 올리기
      </a>
    );
  });

  return (
    <section className="mt-12">
      <SectionTitle>{view.responseCount === 0 ? copy.inviteTitle : "더 물어보기"}</SectionTitle>
      <CardPreview card={card} label="모집 카드 크게 보기" onOpen={() => setOpen(true)} />
      <div className="mt-5 grid gap-2.5">
        {main}
        <div className={`grid gap-2.5 ${rest.length > 1 ? "grid-cols-2" : ""}`}>{rest}</div>
      </div>
      {open && card.image && (
        <CardShareModal
          image={card.image}
          title="모집 카드"
          text={text}
          url={shareUrl}
          postToX={copy.inviteActions.includes("x")}
          onClose={() => setOpen(false)}
          onSaved={() => track("invite_card_saved", { mode: view.mode })}
        />
      )}
    </section>
  );
}

function StampSection({ view, report, shareUrl }: { view: RoomView; report: MirrorReport; shareUrl: string }) {
  // 직접 고르기 전에는 점수에 맞는 도장이 찍혀 있다 (새 답이 와서 점수가 바뀌면 따라간다)
  const [picked, setPicked] = useState<string | null>();
  const stampId = picked === undefined ? defaultStampId(report.egoGap) : picked;
  const [open, setOpen] = useState(false);
  const input: ReportCard = {
    kind: "report",
    nickname: view.nickname,
    mode: view.mode,
    pursuitId: view.pursuitId,
    report: { ...report, notes: [] },
    stampId,
    host: new URL(shareUrl).host,
  };
  const card = useCardImage(input);
  // X·카톡은 링크 미리보기를 주소별로 오래 기억한다. 주소 끝을 바꿔 모집 카드 대신 결과 카드가 뜨게 한다.
  const resultUrl = `${shareUrl}?n=${report.responseCount}`;
  const reality = report.topReality ? `\n${pursuitLabel(view.pursuitId)}인 줄 알았는데 현실은 "${report.topReality.label}"` : "";
  const stamp = findStamp(stampId);
  const text = `거울치료 결과 자아도취 ${signed(report.egoGap)}점 [${report.grade.title}]${reality}${stamp ? `\n${stamp.label}` : ""}`;

  return (
    <section className="mt-12">
      <SectionTitle>반박 도장 찍기</SectionTitle>
      <StampSelector selected={stampId} onSelect={setPicked} />
      <div className="mt-5">
        <CardPreview card={card} label="성적표 카드 크게 보기" onOpen={() => setOpen(true)} />
      </div>
      <div className="mt-5 grid gap-2.5">
        <Button disabled={!card.image} onClick={() => setOpen(true)}>
          성적표 저장·공유
        </Button>
        <a href={xIntent(text, resultUrl)} target="_blank" rel="noreferrer" className={buttonClass("secondary")}>
          X에 결과 올리기
        </a>
      </div>
      {open && card.image && (
        <CardShareModal
          image={card.image}
          title="성적표 카드"
          text={text}
          url={resultUrl}
          onClose={() => setOpen(false)}
          onSaved={() => track("report_card_saved", { mode: view.mode, stamp: stampId ?? "none", grade: report.grade.id })}
        />
      )}
    </section>
  );
}

function Notes({ title, code, notes, ownerToken, onChanged }: { title: string; code: string; notes: NoteView[]; ownerToken: string; onChanged: () => Promise<void> }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (notes.length === 0) return null;

  const toggle = async (note: NoteView) => {
    setBusyId(note.id);
    setError(null);
    try {
      await setNoteHidden(code, note.id, !note.isHidden, ownerToken);
      await onChanged();
    } catch (e) {
      setError(errorMessage(e));
    }
    setBusyId(null);
  };

  return (
    <section className="mt-12">
      <SectionTitle>
        {title} {notes.length}개
      </SectionTitle>
      <p className="-mt-2 mb-4 text-sm text-muted">숨기면 다른 사람에게 안 보여요. 점수와 순위는 그대로예요.</p>
      {error && <Notice>{error}</Notice>}
      <ul className="divide-y divide-line border-y border-line">
        {notes.map((note) => (
          <li key={note.id} className="flex items-center justify-between gap-3 py-1.5">
            <span className={`py-2 text-[15px] leading-snug ${note.isHidden ? "text-muted line-through decoration-line-strong" : "font-medium"}`}>{note.text}</span>
            <button
              type="button"
              disabled={busyId !== null}
              onClick={() => toggle(note)}
              className="flex min-h-11 shrink-0 items-center gap-1.5 pl-3 text-sm font-semibold text-muted hover:text-ink disabled:opacity-50"
            >
              {note.isHidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              {note.isHidden ? "다시 보이기" : "숨기기"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
