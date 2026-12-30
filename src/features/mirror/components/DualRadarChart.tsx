"use client";

import { motion } from "framer-motion";
import { signed } from "../engine";
import { axisPoint, radarPoints, toPath } from "../geometry";
import { COLOR, otherColor } from "../theme";

const W = 380;
const H = 292;
const CX = W / 2;
const CY = 158;
const R = 104;

/** 5축 이중 레이더: 내 착각(시안) 위에 남이 본 현실이 0.3초 뒤 겹친다. */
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
  const color = otherColor(egoGap);
  const summary = axes.map((axis, i) => `${axis} 나 ${self[i]}, ${otherLabel} ${other[i]}`).join(". ");

  const layer = (scores: number[], stroke: string, fill: string, delay: number) => (
    <motion.g
      initial={{ opacity: 0, scale: 0.2 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ delay, duration: 0.6, ease: [0.2, 0.9, 0.25, 1] }}
      style={{ transformBox: "view-box", transformOrigin: `${CX}px ${CY}px` }}
    >
      <path d={toPath(radarPoints(scores, CX, CY, R), true)} fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
      {radarPoints(scores, CX, CY, R).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3} fill={stroke} />
      ))}
    </motion.g>
  );

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} className="w-full">
        {[25, 50, 75, 100].map((level) => (
          <path key={level} d={toPath(radarPoints(Array(n).fill(level), CX, CY, R), true)} fill="none" stroke="#fff" strokeOpacity={level === 100 ? 0.22 : 0.09} />
        ))}
        {axes.map((axis, i) => {
          const [x, y] = axisPoint(i, n, CX, CY, R);
          return <line key={axis} x1={CX} y1={CY} x2={x} y2={y} stroke="#fff" strokeOpacity={0.09} />;
        })}
        {layer(self, COLOR.self, COLOR.selfFill, 0)}
        {layer(other, color.stroke, color.fill, 0.3)}
        {axes.map((axis, i) => {
          const [x, y] = axisPoint(i, n, CX, CY, R + 15);
          const side = x - CX;
          const anchor = Math.abs(side) < 12 ? "middle" : side > 0 ? "start" : "end";
          const gap = self[i]! - other[i]!;
          const top = y < CY - R ? y - 22 : y > CY + R * 0.7 ? y + 12 : y - 6;
          return (
            <g key={axis} textAnchor={anchor}>
              <text x={x} y={top} fontSize={13.5} fontWeight={600} fill={COLOR.ink}>
                {axis}
              </text>
              <text x={x} y={top + 16} fontSize={12} className="num" fill={COLOR.muted}>
                {self[i]}→{other[i]}
                {gap !== 0 && (
                  <tspan dx={5} fontWeight={700} fill={gap > 0 ? COLOR.lie : COLOR.ok}>
                    {signed(gap)}
                  </tspan>
                )}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="flex justify-center gap-5 text-[13px] font-medium text-muted">
        <span className="flex items-center gap-1.5">
          <i className="size-2.5 rounded-full bg-self" />내 생각
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-2.5 rounded-full" style={{ background: color.stroke }} />
          {otherLabel}
        </span>
      </figcaption>
    </figure>
  );
}
