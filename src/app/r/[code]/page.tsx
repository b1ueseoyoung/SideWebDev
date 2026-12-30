import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { RoomScreen } from "@/features/mirror/components/RoomScreen";
import { modeCopy } from "@/features/mirror/copy";
import { buildReport, signed, topClaimedQuestion } from "@/features/mirror/engine";
import { inviteOgPath, resultOgPath } from "@/features/mirror/ogParams";
import { buildRoomView } from "@/features/mirror/roomView";
import { voterHash } from "@/features/mirror/security";
import { getMirrorStore, SHORT_CODE_PATTERN } from "@/features/mirror/store";
import { siteUrl } from "@/shared/config";

interface Props {
  params: Promise<{ code: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const findRoom = cache(async (code: string) => (SHORT_CODE_PATTERN.test(code) ? getMirrorStore().findRoom(code) : null));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const room = await findRoom(code);
  if (!room) return { title: "없는 거울", robots: { index: false } };

  const store = getMirrorStore();
  const count = await store.countResponses(room.id);
  const claim = topClaimedQuestion(room.mode, room.selfScores);
  const copy = modeCopy(room.mode);

  let title = `${room.nickname}님은 '${claim.axisLabel} ${claim.score}%'라고 주장 중입니다 — ${copy.titleTail}`;
  let description = `“${claim.selfText}” 동의하시나요?`;
  let image = inviteOgPath({ nickname: room.nickname, mode: room.mode, pursuitId: room.pursuitId, claimIndex: claim.index, claimScore: claim.score });

  if (count >= room.unlockThreshold) {
    const report = buildReport({ mode: room.mode, selfScores: room.selfScores, responses: await store.listResponses(room.id) });
    if (report) {
      title = `${room.nickname}님의 거울치료 결과 (${copy.doneBadge(report.responseCount)}): 자아도취 ${signed(report.egoGap)}점 [${report.grade.title}]`;
      description = report.grade.comment;
      image = resultOgPath({
        nickname: room.nickname,
        mode: room.mode,
        pursuitId: room.pursuitId,
        realityId: report.topReality?.id ?? null,
        count: report.responseCount,
        egoGap: report.egoGap,
        realitySync: report.realitySync,
      });
    }
  }

  return {
    title: { absolute: title },
    description,
    robots: { index: false },
    alternates: { canonical: `/r/${room.shortCode}` },
    openGraph: { type: "website", locale: "ko_KR", title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function RoomPage({ params, searchParams }: Props) {
  const { code } = await params;
  const room = await findRoom(code);
  if (!room) notFound();

  const requestHeaders = await headers();
  const store = getMirrorStore();
  // 관리 링크로 들어온 주인에게 방문자 화면이 잠깐 비치지 않도록, 그때는 비워 두고 브라우저가 받아 온다.
  const initialView = (await searchParams).key
    ? null
    : await buildRoomView(store, room, {
        isOwner: false,
        hasVoted: await store.hasVoted(room.id, voterHash(requestHeaders, room.id)),
      });

  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const origin = host ? `${requestHeaders.get("x-forwarded-proto") ?? "http"}://${host}` : undefined;
  return <RoomScreen code={room.shortCode} shareUrl={`${siteUrl(origin)}/r/${room.shortCode}`} initialView={initialView} />;
}
