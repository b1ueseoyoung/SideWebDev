"use client";

import { MotionConfig } from "framer-motion";
import { ArrowRight, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { track } from "@/shared/analytics";
import { Footer } from "@/shared/components/Footer";
import { createRoom, errorMessage } from "../client";
import { modeCopy } from "../copy";
import { checkNickname, NICKNAME_MAX } from "../filter";
import { saveOwnerToken } from "../ownerToken";
import { content, DEFAULT_MODE, MODE_IDS, QUESTION_COUNT } from "../questions";
import type { ModeId, ScaleValue } from "../types";
import { ChoiceGrid } from "./ChoiceGrid";
import { MirrorHero } from "./MirrorHero";
import { QuestionDeck } from "./QuestionDeck";
import { BottomBar, Button, Notice, Screen, TopBar } from "./ui";

type Step = "intro" | "profile" | "deck" | "saving";

export function CreateFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("intro");
  const [mode, setMode] = useState<ModeId>(DEFAULT_MODE);
  const [nickname, setNickname] = useState("");
  const [pursuitId, setPursuitId] = useState<string | null>(null);
  const [scores, setScores] = useState<ScaleValue[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => track("landing_view"), []);

  const go = (next: Step) => {
    setError(null);
    setStep(next);
    window.scrollTo(0, 0);
  };

  const startDeck = () => {
    const checked = checkNickname(nickname);
    if (!checked.ok) return setError(checked.message);
    setNickname(checked.value);
    go("deck");
  };

  const save = async (selfScores: ScaleValue[]) => {
    setScores(selfScores);
    go("saving");
    try {
      const room = await createRoom({ nickname, mode, pursuitId: pursuitId!, selfScores });
      saveOwnerToken(room.shortCode, room.ownerToken);
      track("room_created", { mode });
      router.push(`/r/${room.shortCode}`);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <Screen>
        {step === "intro" && (
          <>
            <TopBar />
            <main className="flex flex-1 flex-col">
              <div className="flex flex-1 flex-col justify-center py-5">
                <MirrorHero />
                <h1 className="mt-8 text-[21px] leading-[1.4] font-bold tracking-[-0.03em]">
                  내가 우긴 나, 남들도 동의할까?
                </h1>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">
                  {QUESTION_COUNT}문항에 답하고 링크 하나만 보내면, 받은 사람이 내 착각을 검증해요. 로그인은 없어요.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <h2 className="col-span-2 text-sm font-semibold text-muted">누구에게 검증받을까?</h2>
                {MODE_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setMode(id);
                      go("profile");
                    }}
                    className="group flex min-h-[104px] flex-col justify-between gap-2 rounded-2xl border border-line-strong bg-surface p-4 text-left transition-colors hover:bg-elevated active:bg-elevated"
                  >
                    <ModeLabel label={content.modes[id].label} />
                    <span className="flex items-end justify-between gap-2 text-[13px] leading-snug text-muted">
                      <span className="break-keep">{content.modes[id].cardSubtitle}</span>
                      <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-1 group-hover:text-ink" />
                    </span>
                  </button>
                ))}
              </div>
              <Footer />
            </main>
          </>
        )}

        {step === "profile" && (
          <form
            className="flex flex-1 flex-col"
            onSubmit={(e) => {
              e.preventDefault();
              if (pursuitId) startDeck();
            }}
          >
            <TopBar onBack={() => go("intro")} right={<span className="text-sm text-muted">{content.modes[mode].shortLabel}</span>} />
            <main className="pt-3 pb-4">
              <p className="mb-6 text-sm font-semibold text-lie">{modeCopy(mode).rule}</p>
              <label htmlFor="nickname" className="text-[21px] font-bold tracking-[-0.03em]">
                뭐라고 불리는 사람?
              </label>
              <input
                id="nickname"
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value);
                  setError(null);
                }}
                maxLength={NICKNAME_MAX * 2}
                placeholder="닉네임 (12자까지)"
                autoComplete="off"
                enterKeyHint="done"
                className="mt-3 h-14 w-full rounded-2xl border border-line-strong bg-surface px-5 text-[17px] font-semibold text-ink placeholder:font-medium placeholder:text-muted focus:border-self focus:outline-none"
              />
              <h2 className="mt-9 text-[21px] font-bold tracking-[-0.03em]">나의 추구미는</h2>
              <p className="mt-1 mb-3.5 text-[15px] text-muted">되고 싶은 나, 아니면 이미 그렇다고 믿는 나</p>
              <ChoiceGrid name="추구미" items={content.pursuits} selected={pursuitId ? [pursuitId] : []} onToggle={setPursuitId} />
            </main>
            <BottomBar>
              {error && <Notice>{error}</Notice>}
              <Button type="submit" disabled={!pursuitId || nickname.trim() === ""}>
                {QUESTION_COUNT}문항 우기러 가기
              </Button>
            </BottomBar>
          </form>
        )}

        {step === "deck" && <QuestionDeck mode={mode} perspective="self" onExit={() => go("profile")} onComplete={save} />}

        {step === "saving" && (
          <main className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
            {error ? (
              <>
                <Notice>{error}</Notice>
                <Button onClick={() => scores && save(scores)}>다시 시도</Button>
                <Button tone="quiet" onClick={() => go("profile")}>
                  닉네임·추구미 고치기
                </Button>
              </>
            ) : (
              <>
                <Loader2 className="size-7 animate-spin text-self" />
                <p className="text-[17px] font-semibold">거울 닦는 중</p>
              </>
            )}
          </main>
        )}
      </Screen>
    </MotionConfig>
  );
}

/** 앞의 아이콘은 글자와 자간이 달라서 떼어 놓는다. */
function ModeLabel({ label }: { label: string }) {
  const [icon, ...name] = label.split(" ");
  return (
    <span className="flex gap-1.5 text-[15px] leading-snug font-bold">
      <span className="shrink-0">{icon}</span>
      <span className="tracking-[-0.03em] break-keep">{name.join(" ")}</span>
    </span>
  );
}
