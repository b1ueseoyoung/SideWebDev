"use client";

import { CopyButton } from "./CopyButton";
import { Button } from "./ui";
import { useModal } from "./useModal";

/** 방문자로 바꾸면 이 브라우저의 주인 기록이 지워진다. 진짜 주인이 잘못 누른 경우를 여기서 붙잡는다. */
export function LeaveOwnerDialog({ ownerUrl, onClose, onConfirm }: { ownerUrl: string; onClose: () => void; onConfirm: () => void }) {
  const dialog = useModal();
  return (
    <dialog
      ref={dialog}
      aria-labelledby="leave-owner-title"
      aria-describedby="leave-owner-body"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // 창 바깥을 누른 경우
      }}
      className="m-auto w-[calc(100%-2.5rem)] max-w-[400px] rounded-3xl border border-line-strong bg-surface text-ink backdrop:bg-black/70"
    >
      <div className="p-6">
        <h2 id="leave-owner-title" className="text-[20px] font-extrabold tracking-[-0.03em]">
          방문자로 바꿀까요?
        </h2>
        <p id="leave-owner-body" className="mt-2.5 text-[15px] leading-relaxed text-ink/90">
          이 기기에서는 주인 화면이 사라져요. <b className="font-bold text-warn">내가 만든 거울이면 관리 링크부터 복사해두세요.</b> 링크가 없으면 성적표를 다시 볼 수 없어요.
        </p>
        <CopyButton className="mt-5" tone="primary" text={ownerUrl} label="관리 링크 복사" />
        <div className="mt-2.5 grid gap-2.5">
          <Button tone="danger" onClick={onConfirm}>
            방문자로 답하기
          </Button>
          <Button tone="quiet" onClick={onClose}>
            취소
          </Button>
        </div>
      </div>
    </dialog>
  );
}
