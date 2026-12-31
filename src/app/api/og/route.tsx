import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import type { ReactNode } from "react";
import { modeCopy } from "@/features/mirror/copy";
import { gradeFor, OVERRATED_FROM, signed } from "@/features/mirror/engine";
import { shatter } from "@/features/mirror/geometry";
import { parseOg, type InviteOg, type ResultOg } from "@/features/mirror/ogParams";
import { content, findReality, pursuitLabel } from "@/features/mirror/questions";
import { COLOR } from "@/features/mirror/theme";
import { SITE } from "@/shared/config";

export const runtime = "edge";

const SIZE = { width: 1200, height: 630 };

let fontPromise: Promise<ArrayBuffer> | undefined;
function loadFont(origin: string): Promise<ArrayBuffer> {
  fontPromise ??= fetch(new URL("/fonts/Pretendard-Bold.woff", origin))
    .then((response) => {
      if (!response.ok) throw new Error(`폰트 응답 ${response.status}`);
      return response.arrayBuffer();
    })
    .catch((error: unknown) => {
      fontPromise = undefined; // 다음 요청에서 다시 시도
      throw error;
    });
  return fontPromise;
}

/** 주소가 잘못됐거나 비어 있으면 서비스 소개 카드를 준다. */
export async function GET(request: NextRequest) {
  const og = parseOg(request.nextUrl.searchParams);
  const font = await loadFont(request.nextUrl.origin).catch((error: unknown) => {
    console.error("[mirror] OG 폰트를 읽지 못해 기본 글꼴로 그립니다", error);
    return null;
  });

  return new ImageResponse(og === null ? <Intro /> : og.type === "invite" ? <Invite {...og.data} /> : <Result {...og.data} />, {
    ...SIZE,
    fonts: font ? [{ name: "Pretendard", data: font, weight: 700, style: "normal" }] : undefined,
    headers: { "Cache-Control": "public, max-age=300, s-maxage=300" },
  });
}

const PAD = 60;
/** 1200px 카드가 휴대폰 미리보기에서 320px 로 줄어도 읽히는 보조 글자 크기 (약 11px 로 보인다) */
const SMALL = 40;
/** 검은 바 위 보조 글자 */
const SOFT = "#CBD5E1";

function Frame({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: COLOR.canvas,
        color: COLOR.ink,
        fontFamily: "Pretendard",
        letterSpacing: "-0.035em",
      }}
    >
      {children}
    </div>
  );
}

/** 색을 채운 거울판에 스치는 빛 */
const glare = "linear-gradient(115deg, rgba(255,255,255,0) 22%, rgba(255,255,255,0.18) 22%, rgba(255,255,255,0.18) 48%, rgba(255,255,255,0) 48%, rgba(255,255,255,0) 60%, rgba(255,255,255,0.13) 60%, rgba(255,255,255,0.13) 67%, rgba(255,255,255,0) 67%)";
const plate = (color: string) => ({ backgroundColor: color, backgroundImage: glare });

/**
 * 판에 간 금. 글자보다 먼저(뒤에) 놓고, (x, y) 는 글자와 배지가 없는 여백으로 잡는다.
 * 이웃한 조각은 변을 함께 쓰므로 선을 한 path 로 그려야 겹친 곳이 진해지지 않는다.
 */
function Cracks({ height, x, y, seed, force }: { height: number; x: number; y: number; seed: number; force: number }) {
  const { width } = SIZE;
  const shards = shatter({ seed, x, y, width, height });
  const outline = (shift: number) =>
    shards.map(({ points }) => `M${points.map(([px, py]) => `${(px + shift).toFixed(1)} ${(py + shift).toFixed(1)}`).join("L")}Z`).join("");
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", top: 0, left: 0 }}>
      {shards.map(({ points, jitter }, i) => (
        <polygon
          key={i}
          points={points.map((point) => point.map((n) => n.toFixed(1)).join(",")).join(" ")}
          fill={jitter > 0.5 ? "#ffffff" : COLOR.canvas}
          fillOpacity={Math.abs(jitter - 0.5) * 0.3}
        />
      ))}
      <path d={outline(3 + force * 2)} fill="none" stroke="rgba(255, 255, 255, 0.4)" strokeWidth={2} />
      <path d={outline(0)} fill="none" stroke={COLOR.crack} strokeWidth={4 + force * 6} />
    </svg>
  );
}

function Tag({ color, size, children }: { color: string; size: number; children: string | string[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", padding: `${size * 0.36}px ${size * 0.8}px`, borderRadius: 40, background: COLOR.canvas, color, fontSize: size, lineHeight: 1.2 }}>
      {[children].flat().map((line) => (
        <span key={line}>{line}</span>
      ))}
    </div>
  );
}

/** 등급 이름을 두 줄로 나눈다. 괄호가 있으면 그 앞에서, 없으면 가운데에 가장 가까운 띄어쓰기에서. */
function twoLines(value: string): string[] {
  const spaces = [...value.matchAll(/ /g)].map((match) => match.index);
  if (spaces.length === 0) return [value];
  const paren = value.indexOf(" (");
  const at = paren > 0 ? paren : spaces.reduce((best, i) => (Math.abs(i - value.length / 2) < Math.abs(best - value.length / 2) ? i : best));
  return [value.slice(0, at), value.slice(at + 1)];
}

function Intro() {
  const half = { display: "flex", flexDirection: "column", justifyContent: "center", height: 310, padding: `0 ${PAD}px`, color: COLOR.canvas, position: "relative", overflow: "hidden" } as const;
  return (
    <Frame>
      <div style={{ ...half, ...plate(COLOR.self) }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 36 }}>
          <span>내가 우긴 나</span>
          <span>{SITE.name}</span>
        </div>
        <span style={{ fontSize: 112, marginTop: 10, letterSpacing: "-0.05em" }}>{content.pursuits[0]!.label}</span>
      </div>
      <div style={{ ...half, ...plate(COLOR.lie), marginTop: 10 }}>
        <Cracks height={310} x={1020} y={40} seed={23} force={0.6} />
        <span style={{ fontSize: 112, letterSpacing: "-0.05em" }}>{content.realities[0]!.label}</span>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 36, marginTop: 10 }}>
          <span>남이 본 나</span>
          <Tag color={COLOR.ink} size={32}>{`${SITE.duration}면 끝`}</Tag>
        </div>
      </div>
    </Frame>
  );
}

function Invite({ nickname, mode, claimIndex, claimScore }: InviteOg) {
  const { cardSubtitle, questions, voterNoun } = content.modes[mode];
  const claim = questions[claimIndex]!.cardText;
  return (
    <Frame>
      <div style={{ display: "flex", flexDirection: "column", height: 520, padding: `34px ${PAD}px 0`, position: "relative", overflow: "hidden", color: COLOR.canvas, ...plate(COLOR.self) }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Tag color={COLOR.self} size={36}>{`${nickname}님 주장`}</Tag>
          <span style={{ fontSize: SMALL }}>{cardSubtitle}</span>
        </div>
        <span style={{ fontSize: Math.min(124, Math.floor(1240 / claim.length)), lineHeight: 1.2, marginTop: 14, letterSpacing: "-0.055em" }}>{claim}</span>
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: PAD, right: PAD, bottom: 34 }}>
          <ScoreRow label="본인 점수" score={claimScore} />
          <ScoreRow label={`${voterNoun} 점수`} score={null} />
        </div>
      </div>
      <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between", padding: `0 ${PAD}px` }}>
        <span style={{ fontSize: 68, letterSpacing: "-0.05em" }}>동의하시나요?</span>
        <div style={{ display: "flex", padding: "14px 32px", borderRadius: 40, background: COLOR.ink, color: COLOR.canvas, fontSize: 40 }}>{modeCopy(mode).cardCta}</div>
      </div>
    </Frame>
  );
}

/** 저장용 모집 카드와 같은 막대. 아직 받지 못한 점수(null)는 빈 칸과 물음표로 둔다. */
function ScoreRow({ label, score }: { label: string; score: number | null }) {
  return (
    <div style={{ display: "flex", alignItems: "center", height: 104 }}>
      <span style={{ width: 200, fontSize: 44 }}>{label}</span>
      {score === null ? (
        <div style={{ display: "flex", flex: 1, height: 62, border: `6px dashed ${COLOR.canvas}` }} />
      ) : (
        <div style={{ display: "flex", flex: 1, height: 62, background: "rgba(11,12,16,0.15)" }}>
          <div style={{ width: `${Math.max(1, score)}%`, height: 62, background: COLOR.canvas }} />
        </div>
      )}
      <div style={{ display: "flex", width: 250, justifyContent: "flex-end", alignItems: "flex-end" }}>
        <span style={{ fontSize: 100, lineHeight: 1, letterSpacing: "-0.05em" }}>{score === null ? "?" : String(score)}</span>
        {score === null ? null : <span style={{ fontSize: 44, lineHeight: 1, marginLeft: 8, marginBottom: 12 }}>점</span>}
      </div>
    </div>
  );
}

function Result({ nickname, mode, pursuitId, realityId, egoGap }: ResultOg) {
  const grade = gradeFor(egoGap, mode);
  const reality = realityId ? findReality(realityId) : undefined;
  const score = signed(egoGap);
  const size = score.length > 3 ? 300 : 370;
  const height = 430;
  return (
    <Frame>
      <div style={{ display: "flex", height, position: "relative", overflow: "hidden", color: COLOR.canvas, ...plate(grade.color) }}>
        {egoGap >= OVERRATED_FROM ? <Cracks height={height} x={1020} y={180} seed={11 + egoGap} force={Math.min(1.4, 0.5 + egoGap / 50)} /> : null}
        <div style={{ display: "flex", alignItems: "flex-end", position: "absolute", left: PAD - 16, top: (height - size) / 2 }}>
          <span style={{ fontSize: size, lineHeight: 1, letterSpacing: "-0.055em" }}>{score}</span>
          <span style={{ fontSize: size * 0.24, lineHeight: 1, marginBottom: size * 0.12, marginLeft: 14 }}>점</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", justifyContent: "space-between", position: "absolute", right: PAD, top: 40, height: height - 80, width: 420 }}>
          <Tag color={COLOR.ink} size={36}>{nickname.length > 6 ? [`${nickname}님의`, "자아도취"] : `${nickname}님의 자아도취`}</Tag>
          <Tag color={grade.color} size={46}>
            {twoLines(grade.title)}
          </Tag>
        </div>
      </div>
      <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center", padding: `0 ${PAD}px` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: SOFT }}>
          <div style={{ display: "flex", position: "relative" }}>
            {/* 취소선도 글자 뒤에 두어, 작게 줄어도 추구미가 읽힌다 */}
            {reality?.tone === "roast" ? <div style={{ position: "absolute", left: -10, right: -10, top: "50%", height: 7, background: COLOR.lie }} /> : null}
            <span style={{ fontSize: 50, lineHeight: 1.2 }}>{pursuitLabel(pursuitId)}</span>
          </div>
          <span style={{ fontSize: SMALL }}>{content.modes[mode].cardSubtitle}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 88, lineHeight: 1.2, letterSpacing: "-0.05em" }}>{reality?.label ?? "판독 불가"}</span>
          <span style={{ fontSize: 36, color: SOFT }}>{SITE.name}</span>
        </div>
      </div>
    </Frame>
  );
}
