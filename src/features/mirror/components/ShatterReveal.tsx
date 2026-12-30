"use client";

import { animate, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { crackLines, toPath } from "../geometry";
import type { Reveal } from "../types";

const W = 400;
const H = 300;
const HIT: [number, number] = [252, 118];

/** 방금 낸 답이 상대의 장담을 깨는 순간. 깎았으면 거울에 금이 가고, 편들었으면 그대로 빛난다. */
export function ShatterReveal({ nickname, reveal, play }: { nickname: string; reveal: Reveal; play: boolean }) {
  const { axisLabel, selfText, ownerScore, voterScore, diff } = reveal.biggestShatter;
  const reduced = useReducedMotion();
  const still = !play || reduced === true;
  const shattered = diff < 0;
  const [shown, setShown] = useState(still ? voterScore : ownerScore);

  useEffect(() => {
    if (still) return;
    const controls = animate(ownerScore, voterScore, {
      delay: 0.75,
      duration: 0.7,
      ease: [0.3, 0, 0.1, 1],
      onUpdate: (value) => setShown(Math.round(value)),
    });
    const buzz = shattered ? setTimeout(() => navigator.vibrate?.([18, 30, 40]), 720) : undefined;
    return () => {
      controls.stop();
      clearTimeout(buzz);
    };
  }, [still, ownerScore, voterScore, shattered]);

  const cracks = useMemo(
    () => (shattered ? crackLines({ seed: 7 + reveal.biggestShatter.index * 13 - diff, x: HIT[0], y: HIT[1], width: W, height: H, rays: diff <= -50 ? 13 : 8 }) : []),
    [shattered, diff, reveal.biggestShatter.index],
  );
  const value = still ? voterScore : shown;

  return (
    <motion.div
      className={`relative overflow-hidden rounded-3xl border bg-surface ${shattered ? "border-lie/45" : "border-ok/45"}`}
      animate={still || !shattered ? undefined : { x: [0, 0, -7, 6, -4, 3, 0] }}
      transition={{ duration: 0.42, delay: 0.7 }}
    >
      <div className="relative z-10 px-6 pt-6 pb-6">
        <p className="text-sm font-semibold text-muted">
          {nickname}님의 주장 <span className="num ml-1 text-self">{ownerScore}%</span>
        </p>
        <p className={`num mt-3 text-[88px] leading-none font-extrabold ${value === ownerScore && ownerScore !== voterScore ? "text-self" : shattered ? "text-lie" : "text-ok"}`}>
          {value}
          <span className="text-[44px]">%</span>
        </p>
        <p className="mt-5 text-[15px] leading-relaxed font-medium text-ink/90">“{selfText}”</p>
      </div>
      {cracks.length > 0 && (
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
          {cracks.map((line, i) => (
            <motion.path
              key={i}
              d={toPath(line.points)}
              fill="none"
              stroke="#fff"
              strokeOpacity={0.16 + line.weight * 0.34}
              strokeWidth={line.weight * 1.5}
              initial={still ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 0.72 + (1 - line.weight) * 0.12, duration: 0.24, ease: "easeOut" }}
            />
          ))}
        </svg>
      )}
      <span className="sr-only">
        {axisLabel}: 본인 {ownerScore}%, 나는 {voterScore}%
      </span>
    </motion.div>
  );
}

export function revealHeadline(nickname: string, reveal: Reveal): string {
  const { axisLabel, diff } = reveal.biggestShatter;
  return diff < 0 ? `방금 ${nickname}님의 '${axisLabel}' 착각을 ${-diff}% 깼습니다!` : `의외로 ${nickname}님 편을 들어줬네요!`;
}
