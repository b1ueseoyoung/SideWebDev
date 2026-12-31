"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { track } from "@/shared/analytics";
import { Footer } from "@/shared/components/Footer";
import { errorMessage, RequestError, submitResponse } from "../client";
import { modeCopy } from "../copy";
import { checkNote, NOTE_MAX } from "../filter";
import { content, pursuitLabel, testimoniesFor } from "../questions";
import { COLOR } from "../theme";
import type { RoomView, ScaleValue, SubmitResponseResult } from "../types";
import { ChoiceGrid } from "./ChoiceGrid";
import { ClaimBars } from "./ClaimBars";
import { Plate } from "./Plate";
import { QuestionDeck } from "./QuestionDeck";
import { BottomBar, Button, Notice, TopBar } from "./ui";

type Step = "teaser" | "deck" | "reality" | "testimony";

/** 티저 → 10문항 → 현실 → 증언·한마디. 리빌은 RoomScreen 이 이어받는다. */
export function VoteFlow({
  view,
  onVoted,
  onAlreadyVoted,
}: {
  view: RoomView;
  onVoted: (result: SubmitResponseResult) => void;
  onAlreadyVoted: () => void;
}) {
  const [step, setStep] = useState<Step>("teaser");
  const [scores, setScores] = useState<ScaleValue[]>([]);
  const [realityId, setRealityId] = useState<string | null>(null);
  const [testimonyIds, setTestimonyIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (next: Step) => {
    setError(null);
    setStep(next);
    window.scrollTo(0, 0);
  };

  const pickReality = (id: string) => {
    setRealityId(id);
    navigator.vibrate?.(10);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => go("testimony"), 220);
  };

  const toggleTestimony = (id: string) =>
    setTestimonyIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));

  const send = async () => {
    const checked = checkNote(note);
    if (!checked.ok) return setError(checked.message);
    setSending(true);
    setError(null);
    try {
      const result = await submitResponse(view.shortCode, { scores, realityId: realityId!, testimonyIds, note: checked.value });
      track("vote_submitted", { mode: view.mode, hasNote: checked.value !== null });
      onVoted(result);
    } catch (e) {
      if (e instanceof RequestError && e.status === 409) return onAlreadyVoted();
      setError(errorMessage(e));
      setSending(false);
    }
  };

  if (step === "teaser") return <Teaser view={view} onStart={() => go("deck")} />;
  if (step === "deck") {
    return (
      <QuestionDeck
        mode={view.mode}
        perspective="voter"
        onExit={() => go("teaser")}
        onComplete={(answers) => {
          setScores(answers);
          go("reality");
        }}
      />
    );
  }

  if (step === "reality") {
    return (
      <main className="flex flex-1 flex-col pb-8">
        <TopBar onBack={() => go("deck")} />
        <p className="pt-3 text-[15px] text-muted">
          {view.nickname}님의 추구미는 <b className="font-semibold text-self">{pursuitLabel(view.pursuitId)}</b>
        </p>
        <h2 className="mt-1.5 mb-5 text-[25px] leading-[1.35] font-bold tracking-[-0.03em]">근데 현실은?</h2>
        <ChoiceGrid name="현실" accent="lie" items={content.realities} selected={realityId ? [realityId] : []} onToggle={pickReality} />
      </main>
    );
  }

  const copy = modeCopy(view.mode);
  const testimonies = testimoniesFor(view.mode);
  const roast = testimonies.filter((t) => t.tone === "roast");
  const warm = testimonies.filter((t) => t.tone === "warm");
  const full = testimonyIds.length >= 2;
  const left = NOTE_MAX - [...note].length;

  return (
    <form
      className="flex flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        if (testimonyIds.length > 0 && !sending) void send();
      }}
    >
      <TopBar
        onBack={() => go("reality")}
        right={
          <p className="num text-sm text-muted" aria-live="polite">
            <span className="text-ink">{testimonyIds.length}</span> / 2
          </p>
        }
      />
      <main className="pt-3 pb-4">
        <h2 className="text-[25px] leading-[1.35] font-bold tracking-[-0.03em]">{copy.testimonyTitle}</h2>
        <p className="mt-1.5 mb-6 text-[15px] text-muted">{copy.testimonyHint}</p>
        <h3 className="mb-2.5 text-sm font-semibold text-lie">팩트 폭격</h3>
        <ChoiceGrid name="팩트 폭격 증언" variant="bubble" accent="lie" items={roast} selected={testimonyIds} onToggle={toggleTestimony} full={full} />
        <h3 className="mt-6 mb-2.5 text-sm font-semibold text-ok">그래도 편들기</h3>
        <ChoiceGrid name="편들기 증언" variant="bubble" accent="lie" items={warm} selected={testimonyIds} onToggle={toggleTestimony} full={full} />

        <label htmlFor="note" className="mt-8 block text-sm font-semibold">
          직접 한마디 <span className="font-medium text-muted">(안 써도 돼요)</span>
        </label>
        <div className="relative mt-2.5">
          <input
            id="note"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setError(null);
            }}
            placeholder="지난주에 긁힌 거 다 봤음"
            autoComplete="off"
            enterKeyHint="done"
            className="h-14 w-full rounded-2xl border border-line-strong bg-surface pr-14 pl-5 text-base font-medium placeholder:text-muted focus:border-lie focus:outline-none"
          />
          <span className={`num absolute top-1/2 right-4 -translate-y-1/2 text-sm ${left < 0 ? "text-warn" : "text-muted"}`}>{left}</span>
        </div>
      </main>
      <BottomBar>
        {error && <Notice>{error}</Notice>}
        <Button type="submit" disabled={testimonyIds.length === 0 || sending || left < 0}>
          {sending ? <Loader2 className="size-5 animate-spin" aria-label="보내는 중" /> : copy.testimonySubmit}
        </Button>
      </BottomBar>
    </form>
  );
}

/** 누르고 들어온 모집 카드가 그대로 이어지는 화면. */
function Teaser({ view, onStart }: { view: RoomView; onStart: () => void }) {
  const claim = view.topClaimedQuestion;
  const { shortLabel, questions, voterNoun } = content.modes[view.mode];
  const copy = modeCopy(view.mode);

  return (
    <main className="flex flex-1 flex-col">
      <Plate color={COLOR.self} className="-mx-5 mt-[calc(env(safe-area-inset-top)*-1)] px-5 pt-[env(safe-area-inset-top)] pb-7">
        <TopBar right={<span className="text-sm font-bold">{shortLabel}</span>} />
        <p className="pt-7 text-[17px] font-extrabold tracking-[-0.03em]">{view.nickname}님 주장</p>
        <h1 className="mt-2 text-[clamp(2.3rem,13vw,3.7rem)] leading-[1.1] font-extrabold tracking-[-0.055em] text-balance">{questions[claim.index]!.cardText}</h1>
        <div className="mt-7">
          <ClaimBars
            rows={[
              { label: "본인 점수", score: claim.score },
              { label: `${voterNoun} 점수`, score: null },
            ]}
          />
        </div>
      </Plate>

      <h2 className="mt-7 mb-5 text-[clamp(2.3rem,14vw,4rem)] leading-tight font-extrabold tracking-[-0.055em]">동의하시나요?</h2>
      <Button onClick={onStart}>{copy.voteButton}</Button>
      <p className="mt-4 text-[14px] text-muted">{copy.voteNote(view.responseCount, view.nickname)}</p>
      <Footer />
    </main>
  );
}
