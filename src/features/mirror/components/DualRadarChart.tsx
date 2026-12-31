"use client";

import { motion } from "framer-motion";
import { axisPoint, radarPoints, toPath } from "../geometry";
import { COLOR, otherColor } from "../theme";

const W = 380;
const H = 270;
const CX = W / 2;
const CY = 143;
const R = 108;

/** 5축 이중 레이더: 내가 본 나와 남이 본 나를 색면 두 장으로 겹친다. */
export function DualRadarChart({
  axes,
  self,
  other,
  egoGap,
  otherLabel,
}: {
  axes: string[];
  /** 축 5개 점수 */
  self: number[];
  other: number[];
  egoGap: number;
  otherLabel: string;
}) {
  const n = axes.length;
  const color = otherColor(egoGap).stroke;
  const summary = axes.map((axis, i) => `${axis} 나 ${self[i]}, ${otherLabel} ${other[i]}`).join(". ");

  const sum = (scores: number[]) => scores.reduce((total, score) => total + score, 0);
  const layers = [
    { scores: self, fill: COLOR.self },
    { scores: other, fill: color },
  ].sort((a, b) => sum(b.scores) - sum(a.scores));

  return (
    <figure className="mb-9">
      <figcaption className="flex gap-4 text-[15px] font-semibold">
        <span className="flex items-center gap-2">
          <i className="size-3 bg-self" />나
        </span>
        <span className="flex items-center gap-2">
          <i className="size-3" style={{ background: color }} />
          {otherLabel}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} className="w-full">
        <path d={toPath(radarPoints(Array(n).fill(100), CX, CY, R), true)} fill={COLOR.elevated} />
        {/* 넓은 쪽을 먼저 깔고 좁은 쪽을 얹는다. 얹은 면은 바탕색 테두리로 떼어 놓고, 가려진 변은 선으로 되살린다. */}
        {layers.map(({ scores, fill }, i) => (
          <motion.path
            key={fill}
            d={toPath(radarPoints(scores, CX, CY, R), true)}
            fill={fill}
            stroke={i === 1 ? COLOR.canvas : undefined}
            strokeWidth={4}
            strokeLinejoin="round"
            initial={{ opacity: 0, scale: 0.2 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ delay: i * 0.3, duration: 0.5, ease: [0.2, 0.9, 0.25, 1] }}
            style={{ transformBox: "view-box", transformOrigin: `${CX}px ${CY}px` }}
          />
        ))}
        <path d={toPath(radarPoints(layers[0]!.scores, CX, CY, R), true)} fill="none" stroke={layers[0]!.fill} strokeWidth={3} strokeLinejoin="round" />
        {axes.map((axis, i) => {
          const [x, y] = axisPoint(i, n, CX, CY, R + 12);
          const side = x - CX;
          return (
            <text
              key={axis}
              x={x}
              y={y < CY - R ? y - 2 : y > CY + R * 0.7 ? y + 14 : y + 5}
              textAnchor={Math.abs(side) < 12 ? "middle" : side > 0 ? "start" : "end"}
              fontSize={14.5}
              fontWeight={700}
              letterSpacing="-0.03em"
              fill={COLOR.ink}
            >
              {axis}
            </text>
          );
        })}
      </svg>
    </figure>
  );
}
