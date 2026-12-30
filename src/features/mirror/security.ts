import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const DEV_SALT = "mirror-therapy-local-development-salt";
let warnedAboutSalt = false;

function hashSalt(): string {
  const salt = process.env.MIRROR_HASH_SALT;
  if (salt && salt.length >= 32) return salt;
  if (!warnedAboutSalt) {
    warnedAboutSalt = true;
    console.warn("[mirror] MIRROR_HASH_SALT 가 없거나 32자보다 짧아 개발용 값을 씁니다. 배포 전에 꼭 설정해야 합니다.");
  }
  return DEV_SALT;
}

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export const createOwnerToken = () => randomBytes(24).toString("hex");
export const hashOwnerToken = (token: string) => sha256(token);

export function verifyOwnerToken(token: string | null | undefined, expectedHash: string): boolean {
  if (!token) return false;
  const actual = Buffer.from(hashOwnerToken(token), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip")?.trim() || "local";
}

/** 앱이 업데이트돼도 같은 사람으로 보도록 버전 숫자를 지운다. */
export function normalizeUserAgent(userAgent: string | null): string {
  return (userAgent ?? "").toLowerCase().replace(/[\d._]+/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
}

export function voterHash(headers: Headers, roomId: string): string {
  return sha256([clientIp(headers), normalizeUserAgent(headers.get("user-agent")), roomId, hashSalt()].join(":"));
}

/* ───────── IP 레이트리밋 (인메모리 슬라이딩 윈도) ─────────
   서버리스에서는 인스턴스마다 따로 센다. 도배를 늦추는 장치이지 정확한 상한은 아니다. */

const globalStore = globalThis as typeof globalThis & { __mirrorRateLimit?: Map<string, number[]> };
const MAX_TRACKED_KEYS = 10_000;

export function takeRateLimit(
  key: string,
  { limit, windowMs, now = Date.now() }: { limit: number; windowMs: number; now?: number },
): { ok: true } | { ok: false; retryAfterSec: number } {
  const hits: Map<string, number[]> = (globalStore.__mirrorRateLimit ??= new Map());
  const recent = (hits.get(key) ?? []).filter((at) => now - at < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return { ok: false, retryAfterSec: Math.ceil((recent[0]! + windowMs - now) / 1000) };
  }
  if (hits.size >= MAX_TRACKED_KEYS) {
    for (const [other, times] of hits) if (now - (times.at(-1) ?? 0) >= windowMs) hits.delete(other);
  }
  hits.set(key, [...recent, now]);
  return { ok: true };
}
