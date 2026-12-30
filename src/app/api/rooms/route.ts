import type { NextRequest } from "next/server";
import { checkNickname } from "@/features/mirror/filter";
import { ApiError, badRequest, handle, json, readObject } from "@/features/mirror/http";
import { content, DEFAULT_MODE, findPursuit, isMode, isScoreList } from "@/features/mirror/questions";
import { clientIp, createOwnerToken, hashOwnerToken, takeRateLimit } from "@/features/mirror/security";
import { getMirrorStore } from "@/features/mirror/store";
import type { CreateRoomResult } from "@/features/mirror/types";
import { siteUrl } from "@/shared/config";

const ROOMS_PER_HOUR = 10;
const HOUR_MS = 60 * 60 * 1000;

export function POST(request: NextRequest) {
  return handle(async () => {
    const body = await readObject(request);

    const nickname = checkNickname(body.nickname);
    if (!nickname.ok) throw badRequest(nickname.message);
    const mode = body.mode ?? DEFAULT_MODE;
    if (!isMode(mode)) throw badRequest("모드를 다시 골라 주세요.");
    if (typeof body.pursuitId !== "string" || !findPursuit(body.pursuitId)) throw badRequest("추구미를 다시 골라 주세요.");
    if (!isScoreList(body.selfScores)) throw badRequest("답이 빠졌거나 값이 맞지 않아요.");

    // 잘못 쓴 요청까지 세면 닉네임을 고치다 막힐 수 있어, 만들 수 있는 요청만 센다.
    const quota = takeRateLimit(`create:${clientIp(request.headers)}`, { limit: ROOMS_PER_HOUR, windowMs: HOUR_MS });
    if (!quota.ok) {
      throw new ApiError(429, "rate_limited", "거울을 너무 많이 만들었어요. 조금 뒤에 다시 만들 수 있어요.", {
        "Retry-After": String(quota.retryAfterSec),
      });
    }

    const ownerToken = createOwnerToken();
    const room = await getMirrorStore().createRoom({
      ownerTokenHash: hashOwnerToken(ownerToken),
      nickname: nickname.value,
      mode,
      pursuitId: body.pursuitId,
      selfScores: body.selfScores,
      unlockThreshold: content.modes[mode].unlockThreshold,
    });

    const shareUrl = `${siteUrl(request.nextUrl.origin)}/r/${room.shortCode}`;
    const result: CreateRoomResult = {
      shortCode: room.shortCode,
      ownerToken,
      shareUrl,
      ownerUrl: `${shareUrl}?key=${ownerToken}`,
    };
    return json(result, 201);
  });
}
