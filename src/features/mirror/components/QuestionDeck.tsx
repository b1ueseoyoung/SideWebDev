"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { content } from "../questions";
import type { ModeId, ScaleValue } from "../types";
import { TopBar } from "./ui";

const FEEDBACK_MS = 180;

/** 한 화면에 한 문항. 답을 누르면 잠깐 채워졌다가 스스로 다음으로 넘어간다. */
export function QuestionDeck({
  mode,
  perspective,
  onComplete,
  onExit,
}: {
  mode: ModeId;
  perspective: "self" | "voter";
  onComplete: (scores: ScaleValue[]) => void;
  onExit: () => void;
}) {
  const { questions } = content.modes[mode];
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState<(ScaleValue | undefined)[]>([]);
  const [picked, setPicked] = useState<ScaleValue | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const question = questions[index]!;
  const self = perspective === "self";
  const shown = picked ?? answers[index];

  const choose = (value: ScaleValue) => {
    if (picked !== null) return; // 넘어가는 중에 한 번 더 눌린 것은 버린다
    navigator.vibrate?.(10);
    setPicked(value);
    const next = [...answers];
    next[index] = value;
    setAnswers(next);
    timer.current = setTimeout(() => {
      setPicked(null);
      setDirection(1);
      if (index + 1 < questions.length) setIndex(index + 1);
      else onComplete(next as ScaleValue[]);
    }, FEEDBACK_MS);
  };

  const back = () => {
    if (picked !== null) return;
    if (index === 0) return onExit();
    setDirection(-1);
    setIndex(index - 1);
  };

  return (
    <div className="flex flex-1 flex-col">
      <TopBar
        onBack={back}
        right={
          <p className="num text-sm text-muted" aria-live="polite">
            <span className="text-ink">{index + 1}</span> / {questions.length}
          </p>
        }
      />
      <div className="flex gap-1" aria-hidden>
        {questions.map((q, i) => (
          <span key={q.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-elevated">
            <span
              className={`block h-full origin-left rounded-full transition-[transform,opacity] duration-300 ${self ? "bg-self" : "bg-lie"} ${
                i > index ? "scale-x-0" : i === index && picked === null ? "opacity-40" : ""
              }`}
            />
          </span>
        ))}
      </div>

      <div className="relative flex flex-1 flex-col justify-center overflow-x-clip py-[clamp(10px,2.2dvh,24px)]">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={question.id}
            initial={{ opacity: 0, x: direction * 36 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -28 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
          >
            <p className={`text-sm font-semibold ${self ? "text-self" : "text-lie"}`}>{question.axisLabel}</p>
            <h2 className="mt-2.5 min-h-[4.2em] text-[clamp(20px,6.2vw,25px)] leading-[1.4] font-bold tracking-[-0.03em] text-pretty">
              {self ? question.selfText : question.voterText}
            </h2>
          </motion.div>
        </AnimatePresence>
      </div>

      <div role="group" aria-label={question.axisLabel} className="grid gap-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {content.scale.map((step) => {
          const active = shown === step.value;
          return (
            <button
              key={step.value}
              type="button"
              aria-pressed={active}
              onClick={() => choose(step.value)}
              className={`relative flex min-h-[clamp(52px,7.6dvh,56px)] items-center justify-between overflow-hidden rounded-2xl border px-5 text-left transition-[transform,border-color] duration-150 ${
                active ? `${self ? "border-self" : "border-lie"} ${picked !== null ? "scale-[0.98]" : ""}` : "border-line bg-surface hover:border-line-strong"
              }`}
            >
              {/* 채워진 너비가 곧 점수다 */}
              <span
                aria-hidden
                style={{ width: active ? "100%" : `${step.value}%` }}
                className={`absolute inset-y-0 left-0 transition-[width] duration-200 ease-out ${self ? "bg-self" : "bg-lie"} ${active ? "opacity-25" : "opacity-[0.09]"}`}
              />
              <span className="relative text-[16px] font-semibold">{step.label}</span>
              <span className={`num relative flex items-center gap-2 text-sm ${active ? "text-ink" : "text-muted"}`}>
                {active && <Check className="size-4" strokeWidth={3} />}
                {step.value}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
