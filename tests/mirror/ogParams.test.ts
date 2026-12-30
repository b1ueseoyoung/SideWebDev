import { describe, expect, it } from "vitest";
import { inviteOgPath, parseOg, resultOgPath } from "@/features/mirror/ogParams";
import { content } from "@/features/mirror/questions";

const pursuitId = content.pursuits[0]!.id;
const query = (path: string) => new URL(path, "http://x").searchParams;
const invite = { nickname: "블루", mode: "x", pursuitId, claimIndex: 0, claimScore: 100 } as const;
const result = { nickname: "블루", mode: "couple", pursuitId, realityId: null, count: 4, egoGap: -27, realitySync: 63 } as const;

describe("OG 주소", () => {
  it("만든 주소를 그대로 다시 읽는다", () => {
    expect(parseOg(query(inviteOgPath(invite)))).toEqual({ type: "invite", data: invite });
    expect(parseOg(query(resultOgPath(result)))).toEqual({ type: "result", data: result });
  });

  it("주소를 고쳐 아무 말이나 찍으려 하면 기본 이미지로 돌린다", () => {
    for (const [key, value] of [["n", "<script>"], ["n", "https://spam.kr"], ["m", "zzz"], ["p", "nope"], ["q", "99"], ["s", "37"], ["t", "etc"]] as const) {
      const params = query(inviteOgPath(invite));
      params.set(key, value);
      expect(parseOg(params), `${key}=${value}`).toBeNull();
    }
    const params = query(resultOgPath(result));
    params.set("g", "9999");
    expect(parseOg(params)).toBeNull();
  });
});
