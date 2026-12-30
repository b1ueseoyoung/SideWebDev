import type { NextRequest } from "next/server";
import { modeCopy } from "@/features/mirror/copy";
import { buildReveal } from "@/features/mirror/engine";
import { checkNote } from "@/features/mirror/filter";
import { ApiError, badRequest, handle, json, readObject, requireRoom } from "@/features/mirror/http";
import { findReality, isScoreList, testimoniesFor } from "@/features/mirror/questions";
import { voterHash } from "@/features/mirror/security";
import { DuplicateVoteError } from "@/features/mirror/store";
import type { ModeId, SubmitResponseResult } from "@/features/mirror/types";

function parseTestimonies(value: unknown, mode: ModeId): string[] {
  if (!Array.isArray(value)) throw badRequest("증언을 1~2개 골라 주세요.");
  const ids = [...new Set<unknown>(value)];
  if (ids.length < 1 || ids.length > 2) throw badRequest("증언을 1~2개 골라 주세요.");
  const allowed = testimoniesFor(mode);
  if (!ids.every((id): id is string => allowed.some((t) => t.id === id))) {
    throw badRequest("없는 증언이 섞여 있어요.");
  }
  return ids;
}

export function POST(request: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  return handle(async () => {
    const { store, room } = await requireRoom((await ctx.params).code);
    const body = await readObject(request);

    if (!isScoreList(body.scores)) throw badRequest("답이 빠졌거나 값이 맞지 않아요.");
    if (typeof body.realityId !== "string" || !findReality(body.realityId)) throw badRequest("현실을 다시 골라 주세요.");
    const testimonyIds = parseTestimonies(body.testimonyIds, room.mode);
    const note = checkNote(body.note);
    if (!note.ok) throw badRequest(note.message);

    try {
      await store.addResponse({
        roomId: room.id,
        voterHash: voterHash(request.headers, room.id),
        scores: body.scores,
        realityId: body.realityId,
        testimonyIds,
        note: note.value,
      });
    } catch (error) {
      if (error instanceof DuplicateVoteError) {
        throw new ApiError(409, "already_voted", modeCopy(room.mode).alreadyVoted);
      }
      throw error;
    }

    const result: SubmitResponseResult = {
      responseCount: await store.countResponses(room.id),
      unlockThreshold: room.unlockThreshold,
      reveal: buildReveal(room.mode, room.selfScores, body.scores),
    };
    return json(result, 201);
  });
}
