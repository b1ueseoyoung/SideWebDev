"use client";

import { Download, Share, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { canShareFile, isInAppBrowser, shareFile, xIntent } from "@/shared/share";
import { CopyButton } from "./CopyButton";
import { Button, buttonClass, Notice } from "./ui";
import type { CardImage } from "./useCardImage";

/** 카드 저장·공유 창. 공유가 되면 공유를, 앱 안 브라우저면 길게 눌러 저장을 앞세운다. */
export function CardShareModal({
  image,
  title,
  text,
  url,
  postToX = true,
  onClose,
  onSaved,
}: {
  image: CardImage;
  title: string;
  text: string;
  url: string;
  /** 둘만 보는 링크는 X 에 올리는 버튼을 뺀다. */
  postToX?: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [shareable, setShareable] = useState(() => canShareFile(image.file));
  const [inApp] = useState(isInAppBrowser);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      element?.close();
    };
  }, []);

  const share = async () => {
    const result = await shareFile(image.file, `${text}\n${url}`);
    if (result === "shared") onSaved();
    if (result === "failed") {
      setShareable(false);
      setError("이 앱에서는 공유 창을 열 수 없어요.");
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-0 h-[100dvh] max-h-none w-full max-w-none overflow-y-auto bg-canvas text-ink backdrop:bg-black"
    >
      <div className="mx-auto flex min-h-full max-w-[480px] flex-col px-5 pt-[env(safe-area-inset-top)] pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex h-14 shrink-0 items-center justify-between">
          <h2 className="text-[17px] font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="-mr-3 grid size-11 place-items-center rounded-full hover:bg-elevated">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center py-3">
          {/* next/image 를 거치면 길게 눌러 저장할 원본이 아니게 된다 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.dataUrl}
            alt={title}
            width={1080}
            height={1350}
            onContextMenu={onSaved}
            className="h-auto max-h-[62dvh] w-auto max-w-full rounded-2xl border border-line [-webkit-touch-callout:default]"
          />
          <p className="mt-3 text-center text-sm font-medium text-muted pointer-fine:hidden">이미지를 꾹 눌러 사진첩에 저장하세요</p>
        </div>
        {error && <Notice>{error}</Notice>}
        <div className="grid gap-2.5">
          {shareable && (
            <Button onClick={share}>
              <Share className="size-[18px]" />
              카드 공유하기
            </Button>
          )}
          {!inApp && (
            <a href={image.dataUrl} download={image.file.name} onClick={onSaved} className={buttonClass(shareable ? "secondary" : "primary")}>
              <Download className="size-[18px]" />
              이미지 저장
            </a>
          )}
          <div className={`grid gap-2.5 ${postToX ? "grid-cols-2" : ""}`}>
            <CopyButton text={url} label="링크 복사" />
            {postToX && (
              <a href={xIntent(text, url)} target="_blank" rel="noreferrer" className={buttonClass("secondary")}>
                X에 올리기
              </a>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
