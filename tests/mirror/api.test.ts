import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getRoom } from "@/app/api/rooms/[code]/route";
import { PATCH as patchResponse } from "@/app/api/rooms/[code]/responses/[responseId]/route";
import { POST as postResponse } from "@/app/api/rooms/[code]/responses/route";
import { POST as postRoom } from "@/app/api/rooms/route";
import { generateMetadata } from "@/app/r/[code]/page";
import type { ApiErrorBody, CreateRoomResult, RoomView, SubmitResponseResult } from "@/features/mirror/types";

const BASE = "http://localhost:3000";
let nextIp = 1;
const freshIp = () => `10.1.${(nextIp += 1)}.1`;

function request(path: string, options: { method?: string; body?: unknown; ip?: string; token?: string } = {}) {
  const headers: Record<string, string> = { "x-forwarded-for": options.ip ?? freshIp(), "user-agent": "vitest" };
  if (options.token) headers["x-mirror-owner-token"] = options.token;
  return new NextRequest(BASE + path, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : typeof options.body === "string" ? options.body : JSON.stringify(options.body),
  });
}

const room = { nickname: "블루", mode: "x", pursuitId: "cool_normal", selfScores: [100, 75, 50, 75, 75, 50, 75, 50, 100, 25] };
const vote = { scores: [25, 25, 50, 75, 25, 50, 75, 50, 50, 50], realityId: "glass_cool", testimonyIds: ["pretend_cool", "never_yield"], note: null as string | null };

const create = async (body: unknown = room, ip?: string) => postRoom(request("/api/rooms", { method: "POST", body, ip }));
const created = async () => (await (await create()).json()) as CreateRoomResult;
const submit = (code: string, body: unknown = vote, ip?: string) =>
  postResponse(request(`/api/rooms/${code}/responses`, { method: "POST", body, ip }), { params: Promise.resolve({ code }) });
const view = async (code: string, options: { ip?: string; token?: string } = {}) =>
  (await (await getRoom(request(`/api/rooms/${code}`, options), { params: Promise.resolve({ code }) })).json()) as RoomView;
const hide = (code: string, responseId: string, body: unknown, token?: string) =>
  patchResponse(request(`/api/rooms/${code}/responses/${responseId}`, { method: "PATCH", body, token }), {
    params: Promise.resolve({ code, responseId }),
  });

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
});

describe("POST /api/rooms", () => {
  it("방을 만들고 링크 두 개를 준다", async () => {
    const response = await create();
    expect(response.status).toBe(201);
    const result = (await response.json()) as CreateRoomResult;
    expect(result.shareUrl).toBe(`${BASE}/r/${result.shortCode}`);
    expect(result.ownerUrl).toBe(`${result.shareUrl}?key=${result.ownerToken}`);
  });

  it.each([
    ["없는 추구미", { ...room, pursuitId: "nope" }],
    ["없는 모드", { ...room, mode: "family" }],
    ["예전 모드", { ...room, mode: "friend" }],
    ["스케일에 없는 점수", { ...room, selfScores: [...room.selfScores.slice(0, 9), 60] }],
    ["문자열 점수", { ...room, selfScores: ["100", ...room.selfScores.slice(1)] }],
    ["일곱 개뿐인 점수", { ...room, selfScores: room.selfScores.slice(0, 7) }],
    ["태그 닉네임", { ...room, nickname: "<script>" }],
    ["링크 닉네임", { ...room, nickname: "spam.kr" }],
    ["깨진 JSON", "{"],
    ["배열", []],
  ])("400: %s", async (_, body) => expect((await create(body)).status).toBe(400));

  it("한 IP 는 한 시간에 10개까지", async () => {
    const ip = freshIp();
    for (let i = 0; i < 10; i += 1) expect((await create(room, ip)).status).toBe(201);
    const blocked = await create(room, ip);
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(3500);
    expect((await create()).status).toBe(201);
  });
});

describe("GET /api/rooms/[code] — 앵커링 방지", () => {
  it("아직 답하지 않은 사람에게는 나머지 점수와 집계가 아예 없다", async () => {
    const { shortCode } = await created();
    await submit(shortCode);
    const seen = await view(shortCode);
    expect(Object.keys(seen).sort()).toEqual([
      "hasVoted", "isOwner", "mode", "nickname", "pursuitId", "responseCount", "shortCode", "topClaimedQuestion", "unlockThreshold",
    ]);
    expect(seen).toMatchObject({ isOwner: false, hasVoted: false, responseCount: 1, topClaimedQuestion: { id: "cool_mention", axisIndex: 0, score: 100 } });
  });

  it("답한 사람과 주인에게는 점수와 집계를 준다", async () => {
    const { shortCode, ownerToken } = await created();
    expect(await view(shortCode, { token: ownerToken })).toMatchObject({ isOwner: true, report: null, selfScores: room.selfScores });
    const ip = freshIp();
    await submit(shortCode, vote, ip);
    expect(await view(shortCode, { ip })).toMatchObject({ isOwner: false, hasVoted: true, report: { responseCount: 1 } });
  });

  it("틀린 토큰은 주인이 아니고, 토큰 해시는 어디에도 안 나온다", async () => {
    const { shortCode, ownerToken } = await created();
    const seen = await view(shortCode, { token: "f".repeat(48) });
    expect(seen.isOwner).toBe(false);
    expect(seen).not.toHaveProperty("selfScores");
    expect(JSON.stringify(await view(shortCode, { token: ownerToken }))).not.toMatch(/hash/i);
  });

  it("없는 방과 이상한 코드는 404", async () => {
    for (const code of ["zzzzzzz", "../../etc", "a"]) {
      expect((await getRoom(request("/api/rooms/x"), { params: Promise.resolve({ code }) })).status).toBe(404);
    }
  });
});

describe("POST responses", () => {
  it("바로 1:1 리빌을 준다", async () => {
    const { shortCode } = await created();
    const response = await submit(shortCode);
    expect(response.status).toBe(201);
    const result = (await response.json()) as SubmitResponseResult;
    expect(result).toMatchObject({ responseCount: 1, unlockThreshold: 3, reveal: { diffs: [-75, -50, 0, 0, -50, 0, 0, 0, -50, 25], biggestShatter: { index: 0, diff: -75 } } });
  });

  it("같은 사람이 다시 내면 409", async () => {
    const { shortCode } = await created();
    const ip = freshIp();
    await submit(shortCode, vote, ip);
    const again = await submit(shortCode, vote, ip);
    expect(again.status).toBe(409);
    expect(((await again.json()) as ApiErrorBody).error.message).toBe("이미 이 친구 거울치료에 참여했어요!");
    expect((await view(shortCode)).responseCount).toBe(1);
  });

  it("동시에 두 번 눌러도 한 번만 들어간다", async () => {
    const { shortCode } = await created();
    const ip = freshIp();
    const statuses = (await Promise.all([submit(shortCode, vote, ip), submit(shortCode, vote, ip)])).map((r) => r.status);
    expect(statuses.sort()).toEqual([201, 409]);
  });

  it.each([
    ["없는 현실", { ...vote, realityId: "nope" }],
    ["없는 증언", { ...vote, testimonyIds: ["pretend_cool", "nope"] }],
    ["증언 없음", { ...vote, testimonyIds: [] }],
    ["증언 세 개", { ...vote, testimonyIds: ["pretend_cool", "never_yield", "good_rep"] }],
    ["링크 메모", { ...vote, note: "https://spam.kr" }],
    ["태그 메모", { ...vote, note: "<script>alert(1)</script>" }],
    ["비속어 메모", { ...vote, note: "아 씨발" }],
    ["31자 메모", { ...vote, note: "가".repeat(31) }],
  ])("400: %s", async (_, body) => {
    const { shortCode } = await created();
    expect((await submit(shortCode, body)).status).toBe(400);
    expect((await view(shortCode)).responseCount).toBe(0);
  });

  it("같은 증언을 두 번 보내면 하나로 센다", async () => {
    const { shortCode, ownerToken } = await created();
    await submit(shortCode, { ...vote, testimonyIds: ["good_rep", "good_rep"] });
    expect((await view(shortCode, { token: ownerToken })).report?.topTestimonies).toMatchObject([{ id: "good_rep", count: 1 }]);
  });
});

describe("모드별 봉인 해제", () => {
  const inMode = async (mode: string) => (await (await create({ ...room, mode })).json()) as CreateRoomResult;
  const metadata = async (code: string) =>
    JSON.stringify(await generateMetadata({ params: Promise.resolve({ code }), searchParams: Promise.resolve({}) }));

  it("모드를 안 보내면 x", async () => {
    const { shortCode } = (await (await create({ ...room, mode: undefined })).json()) as CreateRoomResult;
    expect(await view(shortCode)).toMatchObject({ mode: "x", unlockThreshold: 3 });
  });

  it.each(["x", "insta", "kakao"])("%s: 세 번째 응답에서 열린다", async (mode) => {
    const { shortCode } = await inMode(mode);
    for (const count of [1, 2, 3]) {
      const result = (await (await submit(shortCode)).json()) as SubmitResponseResult;
      expect(result).toMatchObject({ responseCount: count, unlockThreshold: 3 });
      expect((await metadata(shortCode)).includes("t=result")).toBe(count === 3);
    }
  });

  it("couple: 한 명이 답하면 바로 열리고 미리보기도 결과로 바뀐다", async () => {
    const { shortCode, ownerToken } = await inMode("couple");
    const before = await metadata(shortCode);
    expect(before).toContain("t=invite");
    expect(before).toContain("1:1 커플 직구 거울치료");
    expect(before).not.toContain("익명");

    const partner = freshIp();
    const result = (await (await submit(shortCode, vote, partner)).json()) as SubmitResponseResult;
    expect(result).toMatchObject({ responseCount: 1, unlockThreshold: 1 });
    for (const who of [{ token: ownerToken }, { ip: partner }]) {
      const seen = await view(shortCode, who);
      expect(seen.responseCount).toBeGreaterThanOrEqual(seen.unlockThreshold);
      expect(seen.report).toMatchObject({ responseCount: 1, axisSelf: [88, 63, 63, 63, 63], axisAvgOther: [25, 63, 38, 63, 50] });
    }

    const after = await metadata(shortCode);
    expect(after).toContain("t=result");
    expect(after).toContain("블루님 자아도취 +");
    expect(after).not.toContain("익명");
  });

  it("couple: 익명 증언은 받지 않고, 다시 내면 커플용 안내가 나온다", async () => {
    const { shortCode } = await inMode("couple");
    expect((await submit(shortCode, { ...vote, testimonyIds: ["mirror_urgent"] })).status).toBe(400);
    const ip = freshIp();
    await submit(shortCode, vote, ip);
    expect(((await (await submit(shortCode, vote, ip)).json()) as ApiErrorBody).error.message).toBe("이미 이 커플 거울치료에 참여했어요!");
    expect((await submit((await created()).shortCode, { ...vote, testimonyIds: ["mirror_urgent"] })).status).toBe(201);
  });
});

describe("PATCH 메모 숨김", () => {
  it("주인만, 자기 방 메모만, 집계는 그대로", async () => {
    const mine = await created();
    const other = await created();
    const voter = freshIp();
    await submit(mine.shortCode, { ...vote, note: "지난주에 삐짐" }, voter);
    const before = (await view(mine.shortCode, { token: mine.ownerToken })).report!;
    const id = before.notes[0]!.id;

    expect((await hide(mine.shortCode, id, { isHidden: true })).status).toBe(403);
    expect((await hide(mine.shortCode, id, { isHidden: true }, other.ownerToken)).status).toBe(403);
    expect((await hide(other.shortCode, id, { isHidden: true }, other.ownerToken)).status).toBe(404);
    expect((await hide(mine.shortCode, "1", { isHidden: true }, mine.ownerToken)).status).toBe(404);
    expect((await hide(mine.shortCode, id, { isHidden: "yes" }, mine.ownerToken)).status).toBe(400);

    const ok = await hide(mine.shortCode, id, { isHidden: true }, mine.ownerToken);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ id, isHidden: true });

    const after = (await view(mine.shortCode, { token: mine.ownerToken })).report!;
    expect({ ...after, notes: [] }).toEqual({ ...before, notes: [] });
    expect(after.notes).toEqual([{ id, text: "지난주에 삐짐", isHidden: true }]);
    expect((await view(mine.shortCode, { ip: voter })).report?.notes).toEqual([]);

    await hide(mine.shortCode, id, { isHidden: false }, mine.ownerToken);
    expect((await view(mine.shortCode, { ip: voter })).report?.notes).toHaveLength(1);
  });
});
