import { describe, expect, it } from "vitest";
import { content, MODE_IDS } from "@/features/mirror/questions";
import { inviteText, resultText, votedText } from "@/features/mirror/shareText";

const reality = (id: string) => ({ ...content.realities.find((r) => r.id === id)!, count: 3, percent: 100 });

describe("공유 문구", () => {
  it("모집 글은 짧은 주장과 한마디로 끝난다", () => {
    expect(inviteText("x", { index: 0, score: 100 })).toBe("나 긁혀도 금방 털어냄\n이의 있으면 익명으로 반박 ㄱㄱ");
    expect(inviteText("x", { index: 2, score: 75 })).toBe("내 탐라에선 내가 정상인\n이의 있으면 익명으로 반박 ㄱㄱ");
    expect(inviteText("couple", { index: 0, score: 100 })).toBe("나 서운해도 예쁘게 말함\n인정하는지 솔직하게 답해줘");
  });

  it("자신 있게 매긴 문항이 없으면 우기지 않는다", () => {
    expect(inviteText("kakao", { index: 0, score: 50 })).toBe("나 어떤 사람인지 익명으로 팩폭 받음");
    expect(inviteText("couple", { index: 0, score: 0 })).toBe("나 연애할 때 어떤지 솔직하게 답해줘");
  });

  it("어느 문항이든 두 줄 안에 들어가고 연인 모드는 익명이라고 하지 않는다", () => {
    for (const mode of MODE_IDS) {
      content.modes[mode].questions.forEach((_, index) => {
        const lines = inviteText(mode, { index, score: 100 }).split("\n");
        expect(lines).toHaveLength(2);
        expect(Math.max(...lines.map((line) => line.length))).toBeLessThanOrEqual(20);
        expect(lines[0]).not.toMatch(/^나 내 /);
        if (mode === "couple") expect(lines.join("")).not.toContain("익명");
      });
    }
  });

  it("성적표 글은 추구미, 도달가능미, 고른 도장 순서다", () => {
    const report = { egoGap: 55, topReality: reality("glass_cool") };
    expect(resultText("cool_normal", report, "deny")).toBe("추구미: 차분하고 쿨한 정상인\n도달가능미: 겉으론 센 척하는 유리멘탈\n\n인정 못 함");
    expect(resultText("cool_normal", report, null)).toBe("추구미: 차분하고 쿨한 정상인\n도달가능미: 겉으론 센 척하는 유리멘탈");
    expect(resultText("cool_normal", { egoGap: 55, topReality: null }, null)).toBe("거울치료 받았는데 자아도취 +55점 나옴");
  });

  it("답한 사람의 글은 주장에 점수로 대꾸한다", () => {
    const shatter = { index: 0, axisLabel: "멘탈 쿨함", selfText: "", ownerScore: 100, voterScore: 0, diff: -100 } as const;
    expect(votedText("x", "블루", shatter)).toBe("블루님: 긁혀도 금방 털어냄\n나: 0점 드립니다");
  });
});
