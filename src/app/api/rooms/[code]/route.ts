import type { NextRequest } from "next/server";
import { handle, isOwnerRequest, json, requireRoom } from "@/features/mirror/http";
import { buildRoomView } from "@/features/mirror/roomView";
import { voterHash } from "@/features/mirror/security";

export function GET(request: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  return handle(async () => {
    const { store, room } = await requireRoom((await ctx.params).code);
    const hasVoted = await store.hasVoted(room.id, voterHash(request.headers, room.id));
    return json(await buildRoomView(store, room, { isOwner: isOwnerRequest(request, room), hasVoted }));
  });
}
