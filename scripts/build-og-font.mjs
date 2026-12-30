// /api/og 가 읽는 public/fonts/Pretendard-Bold.woff 를 만든다: 자주 쓰는 한글 2,350자 + 영문·기호 + questions.json 의 글자.
// questions.json 에 드문 글자(예: 뷁)를 새로 넣었다면 `npm run fonts` 로 다시 만든다.
import { readFile, writeFile } from "node:fs/promises";
import subsetFont from "subset-font";

const decoder = new TextDecoder("euc-kr");
const chars = new Set();
for (let high = 0xb0; high <= 0xc8; high += 1) {
  for (let low = 0xa1; low <= 0xfe; low += 1) chars.add(decoder.decode(Uint8Array.of(high, low)));
}
for (let code = 0x20; code < 0x7f; code += 1) chars.add(String.fromCharCode(code));
for (let code = 0x3131; code <= 0x3163; code += 1) chars.add(String.fromCharCode(code)); // ㅋㅎㅠ 같은 낱자
for (const ch of "·…—–‘’“”→←%♡♥★☆×") chars.add(ch);
for (const ch of await readFile("src/data/questions.json", "utf8")) if (ch >= " ") chars.add(ch);

const source = await readFile("node_modules/pretendard/dist/web/static/woff/Pretendard-Bold.woff");
const subset = await subsetFont(source, [...chars].join(""), { targetFormat: "woff" });
await writeFile("public/fonts/Pretendard-Bold.woff", subset);
console.log(`Pretendard-Bold.woff: ${chars.size}자, ${Math.round(source.length / 1024)}KB → ${Math.round(subset.length / 1024)}KB`);
