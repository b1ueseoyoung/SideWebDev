import { useEffect, useRef } from "react";

/** 떠 있는 동안 뒤 화면이 스크롤되지 않는 모달. 돌려준 ref 를 <dialog> 에 건다. */
export function useModal() {
  const dialog = useRef<HTMLDialogElement>(null);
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
  return dialog;
}
