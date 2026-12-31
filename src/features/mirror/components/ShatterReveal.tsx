"use client";

import { animate, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { content } from "../questions";
import { COLOR } from "../theme";
import type { ModeId, Reveal } from "../types";
import { Plate } from "./Plate";

const HIT_MS = 720;

/** 방금 낸 답이 상대의 장담을 깨는 순간. 모집 카드의 파란 판이, 깎았으면 금이 가며 빨개지고 편들었으면 초록이 된다. */
export function ShatterReveal({ mode, nickname, reveal, play }: { mode: ModeId; nickname: string; reveal: Reveal; play: boolean }) {
  const { index, axisLabel, ownerScore, voterScore, diff } = reveal.biggestShatter;
  const reduced = useReducedMotion();
  const still = !play || reduced === true;
  const shattered = diff < 0;
  const [shown, setShown] = useState(ownerScore);
  const [struck, setStruck] = useState(false);

  useEffect(() => {
    if (still) return;
    const controls = animate(ownerScore, voterScore, {
      delay: HIT_MS / 1000,
      duration: 0.7,
      ease: [0.3, 0, 0.1, 1],
      onUpdate: (value) => setShown(Math.round(value)),
    });
    const hit = setTimeout(() => {
      setStruck(true);
      if (shattered) navigator.vibrate?.([18, 30, 40]);
    }, HIT_MS);
    return () => {
      controls.stop();
      clearTimeout(hit);
    };
  }, [still, ownerScore, voterScore, shattered]);

  const landed = still || struck;
  const plate = !landed ? COLOR.self : shattered ? COLOR.lie : COLOR.ok;

  return (
    <div className="-mx-5 overflow-x-clip">
      <motion.div animate={still || !shattered ? undefined : { x: [0, 0, -7, 6, -4, 3, 0] }} transition={{ duration: 0.42, delay: HIT_MS / 1000 - 0.02 }}>
        <Plate color={plate} crack={landed && shattered ? { seed: 7 + index * 13 - diff, force: -diff / 50 } : null} className="px-5 pt-6 pb-6">
          <p aria-hidden className="text-[17px] font-extrabold tracking-[-0.03em]">
            {nickname}님 주장 <span className={`num ${landed && diff !== 0 ? "line-through decoration-[3px]" : ""}`}>{ownerScore}%</span>
          </p>
          <p aria-hidden className="num mt-1 -ml-[0.04em] text-[clamp(108px,36vw,164px)] leading-[0.98] font-extrabold whitespace-nowrap">
            {still ? voterScore : shown}
            <span className="text-[0.5em]">%</span>
          </p>
          <p className="mt-3 text-[25px] leading-[1.2] font-extrabold tracking-[-0.045em] text-balance">{content.modes[mode].questions[index]!.cardText}</p>
        </Plate>
      </motion.div>
      <span className="sr-only">
        {axisLabel}: 본인 {ownerScore}%, 나는 {voterScore}%
      </span>
    </div>
  );
}

export function revealHeadline(nickname: string, reveal: Reveal): string {
  const { axisLabel, diff } = reveal.biggestShatter;
  return diff < 0 ? `방금 ${nickname}님의 '${axisLabel}' 착각을 ${-diff}% 깼습니다!` : `의외로 ${nickname}님 편을 들어줬네요!`;
}
