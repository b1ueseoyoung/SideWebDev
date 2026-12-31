/** 저장용 카드 두 장을 순수 Canvas 2D 로 그린다 (1080×1350, 4:5). DOM 캡처 라이브러리는 쓰지 않는다. */
import { SITE } from "@/shared/config";
import { modeCopy } from "./copy";
import { OVERRATED_FROM, signed } from "./engine";
import { axisPoint, radarPoints, shatter, type Point } from "./geometry";
import { content, findStamp, pursuitLabel } from "./questions";
import { COLOR, FONT, otherColor } from "./theme";
import type { ModeId, MirrorReport, RebuttalStamp } from "./types";

const W = 1080;
const H = 1350;
const M = 80;
const INNER = W - M * 2;
/** 큰 글자의 줄 높이 */
const LEADING = 1.16;

export interface InviteCard {
  kind: "invite";
  nickname: string;
  mode: ModeId;
  pursuitId: string;
  claimIndex: number;
  claimScore: number;
  host: string;
}
export interface ReportCard {
  kind: "report";
  nickname: string;
  mode: ModeId;
  pursuitId: string;
  report: MirrorReport;
  /** null 이면 도장을 찍지 않는다. */
  stampId: string | null;
  host: string;
}
export type CardInput = InviteCard | ReportCard;

type Ctx = CanvasRenderingContext2D;
type Weight = 500 | 600 | 700 | 800 | 900;

const sans = (weight: Weight, size: number) => `${weight} ${size}px ${FONT}`;

export async function renderCard(card: CardInput): Promise<HTMLCanvasElement> {
  await loadFonts(card);
  const { canvas, ctx } = createCanvas(W, H);
  if (card.kind === "invite") drawInviteCard(ctx, card);
  else drawReportCard(ctx, card);
  return canvas;
}

/**
 * 웹폰트는 글자 범위마다 파일이 나뉘어 있어 document.fonts.ready 만으로는 부족하다.
 * 화면에 아직 안 나온 글자는 받지 않은 상태라서, 카드에 쓸 글자를 직접 알려 주고 기다린다.
 */
async function loadFonts(card: CardInput) {
  const copy = modeCopy(card.mode);
  const text = [
    JSON.stringify(card),
    JSON.stringify(content.modes[card.mode]),
    copy.cardCta,
    pursuitLabel(card.pursuitId),
    ...content.rebuttalStamps.map((s) => s.label),
    SITE.name,
    "님의주장판독불가자아도취점동의하시나요?나…·0123456789+-%().:/abcdefghijklmnopqrstuvwxyz",
  ].join("");
  await document.fonts.load(sans(800, 40), text);
  await document.fonts.ready;
}

/* ───────── 공통 도구 ───────── */

function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D 를 쓸 수 없습니다");
  return { canvas, ctx };
}

interface TextStyle {
  font: string;
  color: string;
  align?: CanvasTextAlign;
  /** em 단위 자간. 지원하지 않는 브라우저에서는 무시된다. */
  tracking?: number;
}

function applyText(ctx: Ctx, style: TextStyle) {
  ctx.font = style.font;
  ctx.fillStyle = style.color;
  ctx.textAlign = style.align ?? "left";
  ctx.textBaseline = "alphabetic";
  const size = Number(/(\d+(?:\.\d+)?)px/.exec(style.font)?.[1] ?? 0);
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${((style.tracking ?? -0.03) * size).toFixed(2)}px`;
}

function text(ctx: Ctx, value: string, x: number, y: number, style: TextStyle): number {
  applyText(ctx, style);
  ctx.fillText(value, x, y);
  return ctx.measureText(value).width;
}

function wrap(ctx: Ctx, value: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of value.split(" ")) {
    const joined = line ? `${line} ${word}` : word;
    if (ctx.measureText(joined).width <= maxWidth) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const ch of word) {
      if (line && ctx.measureText(line + ch).width > maxWidth) {
        lines.push(line);
        line = "";
      }
      line += ch;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** 줄 수는 그대로 두고 폭을 좁혀, 마지막 줄에 한 단어만 남는 일을 막는다. */
function balance(ctx: Ctx, value: string, width: number, lines: string[]): string[] {
  let best = lines;
  for (let narrower = width - 20; lines.length > 1 && narrower > width * 0.55; narrower -= 20) {
    const next = wrap(ctx, value, narrower);
    if (next.length > lines.length) break;
    best = next;
  }
  return best;
}

/** maxLines(와 height) 안에 들어갈 때까지 글자를 줄인다. 최소 크기에서도 넘치면 말줄임표로 끝낸다. */
function fit(ctx: Ctx, value: string, o: { weight: Weight; max: number; min: number; width: number; maxLines: number; height?: number }) {
  for (let size = o.max; ; size -= 2) {
    applyText(ctx, { font: sans(o.weight, size), color: COLOR.ink });
    const lines = wrap(ctx, value, o.width);
    const tall = o.height !== undefined && lines.length * size * LEADING > o.height;
    if (lines.length <= o.maxLines && (!tall || size - 2 < o.min)) return { size, lines: balance(ctx, value, o.width, lines) };
    if (size - 2 < o.min) {
      const kept = lines.slice(0, o.maxLines);
      let last = kept[o.maxLines - 1]!;
      while (last && ctx.measureText(`${last}…`).width > o.width) last = last.slice(0, -1);
      kept[o.maxLines - 1] = `${last}…`;
      return { size, lines: kept };
    }
  }
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, o: { fill?: string; stroke?: string; line?: number }) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (o.fill) {
    ctx.fillStyle = o.fill;
    ctx.fill();
  }
  if (o.stroke) {
    ctx.strokeStyle = o.stroke;
    ctx.lineWidth = o.line ?? 2;
    ctx.stroke();
  }
}

function polygon(ctx: Ctx, points: readonly Point[], o: { fill?: string; stroke?: string; line?: number; dash?: number[] }) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  if (o.fill) {
    ctx.fillStyle = o.fill;
    ctx.fill();
  }
  if (o.stroke) {
    ctx.save();
    ctx.setLineDash(o.dash ?? []);
    ctx.lineJoin = "round";
    ctx.strokeStyle = o.stroke;
    ctx.lineWidth = o.line ?? 2;
    ctx.stroke();
    ctx.restore();
  }
}

function dot(ctx: Ctx, [x, y]: Point, radius: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

/** y = lineY 를 거울 삼아 draw 가 그린 것을 아래로 비춘다. */
function reflect(ctx: Ctx, lineY: number, depth: number, strength: number, draw: (target: Ctx) => void) {
  const { canvas, ctx: mirror } = createCanvas(W, depth);
  mirror.setTransform(1, 0, 0, -1, 0, lineY);
  draw(mirror);
  mirror.setTransform(1, 0, 0, 1, 0, 0);
  mirror.globalCompositeOperation = "destination-in";
  const fade = mirror.createLinearGradient(0, 0, 0, depth);
  fade.addColorStop(0, `rgba(0,0,0,${strength})`);
  fade.addColorStop(1, "rgba(0,0,0,0)");
  mirror.fillStyle = fade;
  mirror.fillRect(0, 0, W, depth);
  ctx.drawImage(canvas, 0, lineY);
}

function fillDark(ctx: Ctx) {
  ctx.fillStyle = COLOR.canvas;
  ctx.fillRect(0, 0, W, H);
}

interface Impact {
  x: number;
  y: number;
  seed: number;
  /** 클수록 금이 굵다. */
  force: number;
}

/** 카드 위쪽을 채우는 색 거울판. 금은 판에만 가고, 글자는 모두 이 뒤에 그려 금 위에 온다. */
function drawMirror(ctx: Ctx, height: number, color: string, impact: Impact | null) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, height);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, height);
  // 비스듬히 스치는 빛
  for (const [left, width, alpha] of [[250, 330, 0.16], [640, 90, 0.12]] as const) {
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.moveTo(left + height * 0.32, 0);
    ctx.lineTo(left + width + height * 0.32, 0);
    ctx.lineTo(left + width - height * 0.32, height);
    ctx.lineTo(left - height * 0.32, height);
    ctx.fill();
  }
  if (impact) {
    // 이웃한 조각은 변을 함께 쓰므로 선은 한 번에 긋는다. 따로 그으면 겹친 곳이 진해진다.
    const cracks = new Path2D();
    for (const { points, jitter } of shatter({ ...impact, width: W, height })) {
      const shard = new Path2D();
      points.forEach(([x, y], i) => (i === 0 ? shard.moveTo(x, y) : shard.lineTo(x, y)));
      shard.closePath();
      cracks.addPath(shard);
      ctx.fillStyle = jitter > 0.5 ? `rgba(255,255,255,${(jitter - 0.5) * 0.3})` : `rgba(11,12,16,${(0.5 - jitter) * 0.3})`;
      ctx.fill(shard);
    }
    ctx.save();
    ctx.translate(4, 4);
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 2;
    ctx.stroke(cracks);
    ctx.restore();
    ctx.strokeStyle = COLOR.crack;
    ctx.lineWidth = 5 + impact.force * 5;
    ctx.stroke(cracks);
  }
  ctx.restore();
}

/** 색 거울판 위에 붙이는 까만 이름표. 유리가 깨져도 글자는 그대로 읽힌다. */
function drawTag(ctx: Ctx, value: string, x: number, y: number, o: { size: number; color: string; height: number; align?: "left" | "right" }) {
  applyText(ctx, { font: sans(800, o.size), color: o.color });
  const width = ctx.measureText(value).width + o.height * 0.84;
  const left = o.align === "right" ? x - width : x;
  box(ctx, left, y, width, o.height, o.height / 2, { fill: COLOR.canvas });
  text(ctx, value, left + width / 2, y + o.height / 2 + o.size * 0.36, { font: sans(800, o.size), color: o.color, align: "center" });
}

/* ───────── 카드 1: 모집 ───────── */

function drawInviteCard(ctx: Ctx, card: InviteCard) {
  const mode = content.modes[card.mode];
  const claim = mode.questions[card.claimIndex]!;
  const plate = 960;
  const base = plate - 24;
  fillDark(ctx);

  // 숫자는 100% 가 폭을 꽉 채우는 크기
  let size = 470;
  for (; size > 300; size -= 5) {
    applyText(ctx, { font: sans(800, size), color: COLOR.canvas, tracking: -0.055 });
    if (ctx.measureText(String(card.claimScore)).width + size * 0.47 <= INNER + size * 0.05) break;
  }
  const drawScore = (target: Ctx, color: string) => {
    const left = M - size * 0.05;
    const width = text(target, String(card.claimScore), left, base, { font: sans(800, size), color, tracking: -0.055 });
    text(target, "%", left + width, base, { font: sans(800, size * 0.53), color });
  };

  drawMirror(ctx, plate, COLOR.self, null);
  drawTag(ctx, `${card.nickname}님 주장`, M, 72, { size: 44, color: COLOR.self, height: 80 });
  const bottom = base - size * 0.72 - 36;
  const short = fit(ctx, claim.cardText, { weight: 800, max: 190, min: 90, width: INNER, maxLines: 2, height: bottom - 184 });
  const first = bottom - short.size * (LEADING * (short.lines.length - 1) + 0.16);
  short.lines.forEach((line, i) =>
    text(ctx, line, M - 6, first + short.size * LEADING * i, { font: sans(800, short.size), color: COLOR.canvas, tracking: -0.055 }),
  );
  drawScore(ctx, COLOR.canvas);
  reflect(ctx, plate, 60, 0.55, (target) => drawScore(target, COLOR.self));

  const ask = fit(ctx, "동의하시나요?", { weight: 800, max: 160, min: 90, width: INNER, maxLines: 1 });
  text(ctx, ask.lines[0]!, M - 6, 1120, { font: sans(800, ask.size), color: COLOR.ink, tracking: -0.05 });
  box(ctx, M, 1168, INNER, 96, 48, { fill: COLOR.ink });
  const cta = fit(ctx, modeCopy(card.mode).cardCta, { weight: 800, max: 48, min: 32, width: INNER - 72, maxLines: 1 });
  text(ctx, cta.lines[0]!, W / 2, 1216 + cta.size * 0.36, { font: sans(800, cta.size), color: COLOR.canvas, align: "center", tracking: -0.04 });
  drawFooter(ctx, card);
}

/** 맨 아래 작은 한 줄: 어느 모드인지, 그리고 브랜드와 주소. 주소가 길면 함께 줄인다. */
function drawFooter(ctx: Ctx, card: CardInput) {
  const left = content.modes[card.mode].cardSubtitle;
  const right = `${SITE.name} · ${card.host}`;
  const style = (size: number): TextStyle => ({ font: sans(600, size), color: "#B4B8C2" });
  let size = 35;
  for (; size > 22; size -= 1) {
    applyText(ctx, style(size));
    if (ctx.measureText(left).width + ctx.measureText(right).width + 36 <= INNER) break;
  }
  text(ctx, left, M, 1312, style(size));
  text(ctx, right, W - M, 1312, { ...style(size), align: "right" });
}

/* ───────── 카드 2: 성적표 ───────── */

/** 점수, 등급, 추구미 → 현실, 도장만 크게 둔다. 메타인지·최대 착각·증언은 화면의 성적표에서 본다. */
function drawReportCard(ctx: Ctx, card: ReportCard) {
  const { report } = card;
  const { axes, voterNoun } = content.modes[card.mode];
  const other = otherColor(report.egoGap);
  const plate = Math.round(H * 0.46);
  fillDark(ctx);

  // 점수판. 과대평가 등급부터 금이 가고, 자아도취가 심할수록 굵다. 맞은 자리는 숫자 오른쪽 위 여백이다.
  const impact = { x: W * 0.85, y: H * 0.16, seed: 11 + (report.biggestDelusion?.index ?? 0) * 17 + report.responseCount, force: report.egoGap / 50 };
  drawMirror(ctx, plate, report.grade.color, report.egoGap >= OVERRATED_FROM ? impact : null);
  const score = signed(report.egoGap);
  let size = 430;
  for (; size > 260; size -= 10) {
    applyText(ctx, { font: sans(800, size), color: COLOR.canvas, tracking: -0.055 });
    if (ctx.measureText(score).width <= 740) break;
  }
  const base = 310 + size * 0.36;
  const left = M - size * 0.05;
  const width = text(ctx, score, left, base, { font: sans(800, size), color: COLOR.canvas, tracking: -0.055 });
  text(ctx, "점", left + width + 8, base, { font: sans(800, size * 0.22), color: COLOR.canvas });
  drawTag(ctx, `${card.nickname}님의 자아도취`, M, 50, { size: 42, color: COLOR.ink, height: 76 });
  const title = fit(ctx, report.grade.title, { weight: 800, max: 54, min: 34, width: INNER - 90, maxLines: 1 });
  drawTag(ctx, title.lines[0]!, M, plate - 126, { size: title.size, color: report.grade.color, height: 92 });

  // 놀림받은 추구미는 그어 버리고, 현실을 크게
  const pursuit: TextStyle = { font: sans(700, 48), color: "#94A3B8" };
  applyText(ctx, pursuit);
  if (report.topReality?.tone === "roast") {
    ctx.fillStyle = COLOR.lie;
    ctx.fillRect(M - 10, 676, ctx.measureText(pursuitLabel(card.pursuitId)).width + 20, 7);
  }
  text(ctx, pursuitLabel(card.pursuitId), M, 697, pursuit);
  const reality = fit(ctx, report.topReality?.label ?? "판독 불가", { weight: 800, max: 100, min: 56, width: INNER, maxLines: 1 });
  text(ctx, reality.lines[0]!, M - 3, 734 + reality.size * 0.8, { font: sans(800, reality.size), color: COLOR.ink, tracking: -0.05 });

  const stamp = findStamp(card.stampId);
  const cx = stamp ? 352 : W / 2;
  drawLegend(ctx, cx, 884, [
    [COLOR.self, "나"],
    [other.stroke, voterNoun],
  ]);
  drawRadar(ctx, axes, report, other, cx);
  if (stamp) drawStamp(ctx, stamp);
  drawFooter(ctx, card);
}

/** 레이더 위에 한 줄로 놓는 범례: ● 나  ● 트친 */
function drawLegend(ctx: Ctx, cx: number, y: number, items: readonly (readonly [color: string, label: string])[]) {
  const style: TextStyle = { font: sans(700, 28), color: COLOR.ink };
  applyText(ctx, style);
  const widths = items.map(([, label]) => 28 + ctx.measureText(label).width);
  let x = cx - (widths.reduce((sum, width) => sum + width, 0) + 30 * (items.length - 1)) / 2;
  items.forEach(([color, label], i) => {
    dot(ctx, [x + 9, y - 10], 9, color);
    text(ctx, label, x + 28, y, style);
    x += widths[i]! + 30;
  });
}

function drawRadar(ctx: Ctx, axes: string[], report: MirrorReport, other: ReturnType<typeof otherColor>, cx: number) {
  const [cy, r] = [1100, 142];
  for (const level of [25, 50, 75, 100]) {
    polygon(ctx, radarPoints(Array(axes.length).fill(level), cx, cy, r), { stroke: `rgba(255,255,255,${level === 100 ? 0.32 : 0.12})`, line: 1.5 });
  }
  axes.forEach((_, i) => polygon(ctx, [[cx, cy], axisPoint(i, axes.length, cx, cy, r)], { stroke: "rgba(255,255,255,0.12)", line: 1.5 }));
  for (const [scores, stroke, fill] of [
    [report.axisSelf, COLOR.self, COLOR.selfFill],
    [report.axisAvgOther, other.stroke, other.fill],
  ] as const) {
    const points = radarPoints(scores, cx, cy, r);
    polygon(ctx, points, { fill, stroke, line: 5 });
    points.forEach((p) => dot(ctx, p, 7, stroke));
  }
  axes.forEach((axis, i) => {
    const [x, y] = axisPoint(i, axes.length, cx, cy, r + 14);
    const align = Math.abs(x - cx) < 14 ? "center" : x > cx ? "left" : "right";
    text(ctx, axis, x, y < cy - r ? y - 4 : y > cy + r * 0.7 ? y + 18 : y + 6, { font: sans(700, 28), color: "#B4B8C2", align });
  });
}

/** 우측 하단에 -6도로 기울여 찍는 반박 도장. 굵은 글자 한 줄과 테두리뿐이다. */
function drawStamp(ctx: Ctx, stamp: RebuttalStamp) {
  const [size, height] = [88, 148];
  const style: TextStyle = { font: sans(900, size), color: stamp.color, align: "center", tracking: -0.04 };
  applyText(ctx, style);
  const width = ctx.measureText(stamp.label).width + 76;

  ctx.save();
  ctx.translate(W - 52 - width / 2, 1150);
  ctx.rotate((-6 * Math.PI) / 180);
  box(ctx, -width / 2, -height / 2, width, height, 14, { stroke: stamp.color, line: 11 });
  text(ctx, stamp.label, 0, size * 0.36, style);
  ctx.restore();
}
