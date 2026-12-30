import { describe, expect, it } from "vitest";
import { checkNickname, checkNote } from "@/features/mirror/filter";

const passes = (value: string) => expect(checkNote(value), value).toEqual({ ok: true, value });
const blocks = (value: string) => expect(checkNote(value).ok, value).toBe(false);

describe("길이와 공백", () => {
  it("닉네임은 1~12자", () => {
    expect(checkNickname("블루")).toEqual({ ok: true, value: "블루" });
    expect(checkNickname("가".repeat(12)).ok).toBe(true);
    expect(checkNickname("가".repeat(13)).ok).toBe(false);
    expect(checkNickname("   ").ok).toBe(false);
    expect(checkNickname(123).ok).toBe(false);
    expect(checkNickname(undefined).ok).toBe(false);
  });
  it("앞뒤 공백과 줄바꿈을 정리한다", () => {
    expect(checkNickname("  파란  고양이\n")).toEqual({ ok: true, value: "파란 고양이" });
  });
  it("이모지는 한 글자로 센다", () => {
    expect(checkNickname("🫠".repeat(12)).ok).toBe(true);
  });
  it("메모는 비워도 되고 30자까지", () => {
    for (const empty of [null, undefined, "", "  "]) expect(checkNote(empty)).toEqual({ ok: true, value: null });
    expect(checkNote("가".repeat(30)).ok).toBe(true);
    expect(checkNote("가".repeat(31)).ok).toBe(false);
    expect(checkNote({}).ok).toBe(false);
  });
});

describe("링크·태그·보이지 않는 문자", () => {
  it.each([
    "https://spam.kr", "HTTP://a.b", "spam.com 오셈", "www.spam.shop", "t.me/abc", "spam . kr", "010-1234-5678",
    "<script>alert(1)</script>", "<img src=x>", "</div>", "안\u202E녕", "안\u200B녕", "\u3164", "안\u0007녕",
  ])("막는다: %j", blocks);
  it.each(["3.5점 드림", "ㅋㅋㅋ >_<", "<3 사랑함", "오케이.. 인정", "a.b.c 순서로", "가족👨‍👩‍👧 같음"])("지나간다: %j", passes);
});

describe("비속어", () => {
  it.each([
    "시발", "씨발놈아", "시 발", "시1발", "진짜 시발 뭐임", "아 진짜시발", "ㅅㅂ", "ㅆㅂ 뭐임", "병 신", "병1신", "ㅂㅅ", "개새끼",
    "개 새 끼", "이새끼", "지랄하네", "좆같네", "느금마", "니애미", "나가 죽어라", "뒤져버려", "틀딱", "fuck you", "f u c k", "bitch",
  ])("막는다: %s", blocks);
  it.each([
    "다시 발표해봐", "시발점이 어디냐", "3시 발로란트 ㄱ", "한번 해보지 그랬어", "일찍 자지 그래", "새끼손가락 걸고 약속",
    "가방 뒤져봄", "병원 신기하네", "좋아 죽어 진짜", "지난주에 삐진 거 다 아는데 100% 실화냐ㅋㅋ", "긁혔네 ㅋㅋㅋ", "Sherlock 같음",
    "개색다른 매력", "class 있음", "답장 1시간 뒤 발송", "ㅇㅈㄹㅇ",
  ])("지나간다: %s", passes);
});
