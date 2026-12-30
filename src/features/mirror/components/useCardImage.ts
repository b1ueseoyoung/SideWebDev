"use client";

import { useEffect, useState } from "react";
import { renderCard, type CardInput } from "../cardRenderer";

export interface CardImage {
  /** <img> 용. 앱 안 브라우저의 "길게 눌러 저장"은 blob: 주소에서 실패하는 일이 많아 data: 를 쓴다. */
  dataUrl: string;
  file: File;
}

/** 카드 PNG 를 미리 만들어 둔다. 공유 창은 손가락을 뗀 직후에만 열 수 있어서, 그때 그리기 시작하면 늦다. */
export function useCardImage(input: CardInput): { image: CardImage | null; failed: boolean } {
  const key = JSON.stringify(input);
  const [state, setState] = useState<{ image: CardImage | null; failed: boolean }>({ image: null, failed: false });

  useEffect(() => {
    let stale = false;
    const parsed = JSON.parse(key) as CardInput;
    renderCard(parsed)
      .then(async (canvas) => {
        const dataUrl = canvas.toDataURL("image/png");
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], `mirror-therapy-${parsed.kind}.png`, { type: "image/png" });
        if (!stale) setState({ image: { dataUrl, file }, failed: false });
      })
      .catch((error: unknown) => {
        console.error("[mirror] 카드 그리기 실패", error);
        if (!stale) setState((previous) => ({ ...previous, failed: true }));
      });
    return () => {
      stale = true;
    };
  }, [key]);

  return state;
}
