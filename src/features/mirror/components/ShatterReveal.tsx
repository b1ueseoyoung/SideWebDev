"use client";

import { animate, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { content } from "../questions";
import { COLOR } from "../theme";
import type { ModeId, Reveal } from "../types";
import { ClaimBars } from "./ClaimBars";
import { Plate } from "./Plate";

const HIT_MS = 720;

/** 방금 낸 답이 상대의 장담을 깨는 순간. 모집 카드의 파란 판이, 깎았으면 금이 가며 빨개지고 편들었으면 초록이 된다. */
export function ShatterReveal({ mode, reveal, play }: { mode: ModeId; reveal: Reveal; play: boolean }) {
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
          <p className="text-[clamp(1.9rem,9.6vw,2.8rem)] leading-[1.12] font-extrabold tracking-[-0.055em] text-balance">{content.modes[mode].questions[index]!.cardText}</p>
          <div aria-hidden className="mt-6">
            <ClaimBars
              rows={[
                { label: "본인이 준 점수", score: ownerScore },
                { label: "내가 준 점수", score: !landed ? null : still ? voterScore : shown },
              ]}
            />
          </div>
        </Plate>
      </motion.div>
      <span className="sr-only">
        {axisLabel}: 본인 {ownerScore}점, 나는 {voterScore}점
      </span>
    </div>
  );
}

export function revealHeadline(nickname: string, reveal: Reveal): string {
  const { axisLabel, diff } = reveal.biggestShatter;
  return diff < 0 ? `방금 ${nickname}님의 '${axisLabel}' 착각을 깼습니다!` : `의외로 ${nickname}님 편을 들어줬네요!`;
}
