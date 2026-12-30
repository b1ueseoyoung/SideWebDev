import type { NextRequest } from "next/server";
import { ApiError, badRequest, handle, isOwnerRequest, json, readObject, requireRoom } from "@/features/mirror/http";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function PATCH(request: NextRequest, ctx: { params: Promise<{ code: string; responseId: string }> }) {
  return handle(async () => {
    const { code, responseId } = await ctx.params;
    const { store, room } = await requireRoom(code);
    if (!isOwnerRequest(request, room)) {
      throw new ApiError(403, "not_owner", "이 거울의 주인만 할 수 있어요.");
    }

    const body = await readObject(request);
    if (typeof body.isHidden !== "boolean") throw badRequest("isHidden 은 true 또는 false 여야 해요.");

    // uuid 가 아닌 값을 그대로 넘기면 Postgres 가 형식 오류(500)를 내므로 먼저 거른다.
    const updated = UUID.test(responseId) ? await store.setHidden(room.id, responseId, body.isHidden) : null;
    if (!updated) throw new ApiError(404, "response_not_found", "이 거울에 없는 메모예요.");
    return json(updated);
  });
}
