/** 정오각형 레이더와 깨진 거울 금의 좌표. 화면(SVG)과 카드(Canvas)가 같은 모양을 쓰게 한 곳에 둔다. */

export type Point = readonly [x: number, y: number];

/** 0번 축이 맨 위, 시계 방향. */
export function axisPoint(index: number, count: number, cx: number, cy: number, radius: number): Point {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
  return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
}

export const radarPoints = (scores: readonly number[], cx: number, cy: number, radius: number): Point[] =>
  scores.map((score, i) => axisPoint(i, scores.length, cx, cy, (radius * score) / 100));

export const toPath = (points: readonly Point[], closed = false) =>
  points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join("") + (closed ? "Z" : "");

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Shard {
  points: Point[];
  /** 조각마다 다른 0~1 값. 빛을 받는 정도에 쓴다. */
  jitter: number;
}

/** (x, y) 를 맞고 조각난 거울판. 조각을 다 모으면 판 전체를 덮는다. */
export function shatter(options: { seed: number; x: number; y: number; width: number; height: number; rays?: number }): Shard[] {
  const { seed, x, y, width, height, rays = 11 } = options;
  const random = seededRandom(seed);
  const reach = Math.hypot(width, height);
  const angles = Array.from({ length: rays }, (_, i) => ((i + (random() - 0.5) * 0.7) * 2 * Math.PI) / rays);
  // 안쪽은 잘게, 바깥은 크게. 마지막 고리는 판 밖까지 나간다.
  const radii = angles.map(() => [0, 0.05, 0.17, 0.4].map((ring) => reach * ring * (0.75 + random() * 0.55)).concat(reach * 1.2));
  const at = (ray: number, ring: number): Point => {
    const [angle, radius] = [angles[ray % rays]!, radii[ray % rays]![ring]!];
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  };

  const shards: Shard[] = [];
  for (let ray = 0; ray < rays; ray += 1) {
    for (let ring = 0; ring < 4; ring += 1) {
      shards.push({ points: [at(ray, ring), at(ray, ring + 1), at(ray + 1, ring + 1), at(ray + 1, ring)], jitter: random() });
    }
  }
  return shards;
}
