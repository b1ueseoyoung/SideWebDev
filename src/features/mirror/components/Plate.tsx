import { useMemo, type ReactNode } from "react";
import { shatter, toPath } from "../geometry";
import { COLOR } from "../theme";

const W = 400;
const H = 320;

export interface Crack {
  seed: number;
  /** 클수록 금이 굵다. */
  force: number;
}

/** 저장용 카드와 같은 색 거울판. 글자는 판 위에 까맣게 얹는다. 금은 오른쪽 위 여백을 맞고 퍼진다. */
export function Plate({ color, crack = null, className = "", children }: { color: string; crack?: Crack | null; className?: string; children: ReactNode }) {
  const [seed, force] = [crack?.seed, crack?.force ?? 0];
  const shards = useMemo(() => (seed === undefined ? [] : shatter({ seed, x: W * 0.85, y: H * 0.2, width: W, height: H })), [seed]);
  return (
    <div className={`plate relative overflow-hidden text-canvas ${className}`} style={{ backgroundColor: color }}>
      {shards.length > 0 && (
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMin slice" className="absolute inset-0 size-full" aria-hidden>
          {shards.map(({ points, jitter }, i) => (
            <path key={i} d={toPath(points, true)} fill={jitter > 0.5 ? "#fff" : COLOR.canvas} fillOpacity={Math.abs(jitter - 0.5) * 0.3} />
          ))}
          <path d={shards.map(({ points }) => toPath(points, true)).join("")} fill="none" stroke={COLOR.crack} strokeWidth={1.6 + force * 1.6} />
        </svg>
      )}
      <div className="relative">{children}</div>
    </div>
  );
}
