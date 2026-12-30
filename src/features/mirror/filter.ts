/** 닉네임·메모 필터. 서버가 최종 판정하고, 화면은 같은 함수로 미리 알려 준다. */

export const NICKNAME_MAX = 12;
export const NOTE_MAX = 30;

export type FilterResult = { ok: true; value: string } | { ok: false; message: string };

// 제어문자, 글자 방향을 뒤집는 문자, 보이지 않는 채움 문자. (이모지를 잇는 U+200D 는 남긴다)
const FORBIDDEN_CHARS = /[\p{Cc}\u061C\u200B\u200C\u200E\u200F\u2028-\u202E\u2060-\u206F\uFEFF\u115F\u1160\u3164\uFFA0\uFFFD]/u;
const HTML_TAG = /<\s*[a-z/!?]/i;
const URL_LIKE =
  /(?:https?|ftp)\s*:|:\/\/|\bwww\s*\.|[a-z0-9-]+\s*\.\s*(?:com|net|org|kr|io|me|gg|co|xyz|app|dev|link|shop|site|info|biz|tv|ly|to|cc|ru|cn|jp)(?![a-z])/i;
const PHONE = /01[016789][\s.-]?\d{3,4}[\s.-]?\d{4}/;

// 글자 사이에 끼운 기호·숫자·공백까지 잡되, "다시 발표"·"해보지"·"뒤져봄" 같은 멀쩡한 말은 지나가게 한다.
const gap = "[\\s\\d._\\-~*!@#^]*";
const spaced = (word: string) => [...word].join(gap);
const PROFANITY: RegExp[] = [
  new RegExp(`(?<![가-힣\\d])[시씨쉬]${gap}[발팔빨벌](?!점|역|택시|자|표|전)`),
  /[씨쒸][발팔빨]|시[발팔]([놈년새]|$)/,
  /(?<![ㄱ-ㅎ])[ㅅㅆ]\s*ㅂ(?![ㄱ-ㅎ])/,
  new RegExp(spaced("병신")),
  /(?<![ㄱ-ㅎ])ㅂ\s*ㅅ(?![ㄱ-ㅎ])/,
  new RegExp(`개${gap}[새색쉐]${gap}[끼기키]`),
  /[새쉐][끼키](?!손|줄|고양이|강아지)/,
  new RegExp(spaced("지랄")),
  /(?<![ㄱ-ㅎ])ㅈ\s*ㄹ(?![ㄱ-ㅎ])/,
  /[좆좃]|존나게?\s*(못|싫|역겹)/,
  /(니|느|너희?)\s*(애미|에미|엄마\s*없|금마)|느금|엠창|애미\s*없/,
  /창녀|걸레\s*(년|같)|육변기|김치녀|된장녀|한남충|맘충|틀딱|급식충/,
  /강간|따먹|섹스|야동|보지[년털]|자지털/,
  /[가-힣]*(뒤져|뒈져|디져)\s*(라|버려)|나가\s*(죽|뒤)|죽어\s*(라|버려)|자살\s*(해|하|각)|죽여\s*버/,
  /f+\s*u+\s*c+\s*k|\bs+h+i+t+\b|b+i+t+c+h|\bc+u+n+t+\b|n+i+g+g+(a|e+r)/i,
];

export function hasProfanity(value: string): boolean {
  const normalized = value.normalize("NFC").toLowerCase();
  return PROFANITY.some((pattern) => pattern.test(normalized));
}

function clean(raw: unknown, what: string, max: number): FilterResult {
  if (typeof raw !== "string") return { ok: false, message: `${what} 형식이 맞지 않아요.` };
  // 유니코드 표시 규칙이 다른 같은 글자를 하나로 맞추고, 줄바꿈·연속 공백은 한 칸으로 만든다.
  const value = raw.normalize("NFC").replace(/[\s\u00A0]+/gu, " ").trim();
  if (FORBIDDEN_CHARS.test(value)) return { ok: false, message: `${what}에 쓸 수 없는 문자가 들어 있어요.` };
  const length = [...value].length;
  if (length < 1) return { ok: false, message: "빈칸으로는 보낼 수 없어요." };
  if (length > max) return { ok: false, message: `${max}자까지 쓸 수 있어요.` };
  if (HTML_TAG.test(value)) return { ok: false, message: `${what}에 태그는 넣을 수 없어요.` };
  if (URL_LIKE.test(value)) return { ok: false, message: `${what}에 링크는 넣을 수 없어요.` };
  if (PHONE.test(value)) return { ok: false, message: `${what}에 전화번호는 넣을 수 없어요.` };
  if (hasProfanity(value)) return { ok: false, message: "심한 말은 거울도 못 비춰요. 순한 맛으로 부탁해요." };
  return { ok: true, value };
}

export const checkNickname = (raw: unknown) => clean(raw, "닉네임", NICKNAME_MAX);

/** 메모는 선택이다. 비어 있으면 null 로 돌려준다. */
export function checkNote(raw: unknown): { ok: true; value: string | null } | { ok: false; message: string } {
  if (raw === null || raw === undefined || (typeof raw === "string" && raw.trim() === "")) return { ok: true, value: null };
  return clean(raw, "한마디", NOTE_MAX);
}
