export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 클립보드 API 가 막힌 인앱 웹뷰용
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
    (document.querySelector("dialog[open]") ?? document.body).append(area);
    area.select();
    area.setSelectionRange(0, text.length);
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      area.remove();
    }
  }
}

export const xIntent = (text: string, url: string) =>
  `https://x.com/intent/post?${new URLSearchParams({ text, url }).toString()}`;

export function canShareFile(file: File): boolean {
  try {
    return typeof navigator.share === "function" && navigator.canShare?.({ files: [file] }) === true;
  } catch {
    return false;
  }
}

/** "shared" 공유함, "cancelled" 사용자가 닫음, "failed" 웹뷰가 막음 */
export async function shareFile(file: File, text: string): Promise<"shared" | "cancelled" | "failed"> {
  try {
    await navigator.share({ files: [file], text });
    return "shared";
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError" ? "cancelled" : "failed";
  }
}

/** 파일 내려받기가 막혀 있는 앱 안 브라우저인지. */
export const isInAppBrowser = () =>
  /KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|Twitter|Barcelona|Threads|\bLine\/|NAVER\(|DaumApps|; wv\)/i.test(navigator.userAgent);
