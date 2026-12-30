import "server-only";
import { buildReport, topClaimedQuestion } from "./engine";
import type { MirrorStore } from "./store";
import type { RoomRecord, RoomView } from "./types";

const PUBLIC_NOTE_LIMIT = 30;

/**
 * 보는 사람에 맞춰 방 정보를 만든다.
 * 아직 답하지 않은 사람에게는 나머지 점수와 집계를 아예 담지 않는다 (남의 답에 끌려가지 않게).
 */
export async function buildRoomView(
  store: MirrorStore,
  room: RoomRecord,
  viewer: { isOwner: boolean; hasVoted: boolean },
): Promise<RoomView> {
  const base = {
    shortCode: room.shortCode,
    nickname: room.nickname,
    mode: room.mode,
    pursuitId: room.pursuitId,
    unlockThreshold: room.unlockThreshold,
    isOwner: viewer.isOwner,
    hasVoted: viewer.hasVoted,
    topClaimedQuestion: topClaimedQuestion(room.mode, room.selfScores),
  };
  if (!viewer.isOwner && !viewer.hasVoted) {
    return { ...base, responseCount: await store.countResponses(room.id) };
  }

  const responses = await store.listResponses(room.id);
  return {
    ...base,
    responseCount: responses.length,
    selfScores: room.selfScores,
    report: buildReport({
      mode: room.mode,
      selfScores: room.selfScores,
      responses,
      includeHiddenNotes: viewer.isOwner,
      noteLimit: viewer.isOwner ? undefined : PUBLIC_NOTE_LIMIT,
    }),
  };
}
