"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { content, unbroken } from "../questions";
import { COLOR } from "../theme";
import { Plate } from "./Plate";
import { TopBar } from "./ui";

const REFLECT_MS = 1100;
const REVEAL_MS = 2300;

/** 거울판 위에는 우기는 말, 아래에는 그 그림자. 그림자가 뒤집히며 남들이 본 모습으로 바뀐다. */
export function MirrorHero() {
  const [{ index, revealed }, setFrame] = useState({ index: 0, revealed: false });

  useEffect(() => {
    const timer = setTimeout(
      () => setFrame((f) => (f.revealed ? { index: f.index + 1, revealed: false } : { ...f, revealed: true })),
      revealed ? REVEAL_MS : REFLECT_MS,
    );
    return () => clearTimeout(timer);
  }, [index, revealed]);

  const claim = content.pursuits[index % content.pursuits.length]!.label;
  const truth = content.realities[index % content.realities.length]!.label;
  // 두 줄짜리 말이 나와도 아래 내용이 밀리지 않게 높이를 잡아 둔다
  const line = "flex text-[clamp(2.2rem,12.7vw,3.7rem)] leading-[1.12] font-extrabold tracking-[-0.055em] text-balance";

  return (
    <div className="-mx-5 mt-[calc(env(safe-area-inset-top)*-1)] select-none">
      <Plate color={COLOR.self} className="px-5 pt-[env(safe-area-inset-top)] pb-1.5">
        <TopBar />
        <div aria-hidden className="pt-3">
          <p className="text-[17px] font-extrabold tracking-[-0.03em]">내가 우긴 나</p>
          <div className={`${line} mt-1.5 min-h-[2.24em] items-end`}>
            <AnimatePresence mode="wait">
              <motion.p
                key={index}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={{ duration: 0.3, ease: "easeOut" }}
              >
                {claim}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
      </Plate>

      <div aria-hidden className="px-5" style={{ perspective: 700 }}>
        <div className={`${line} min-h-[3em] items-start`}>
          <AnimatePresence mode="wait" initial={false}>
            {revealed ? (
              <motion.div
                key={`truth-${index}`}
                className="origin-top pt-[0.12em]"
                initial={{ opacity: 0, rotateX: 95 }}
                animate={{ opacity: 1, rotateX: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={{ type: "spring", stiffness: 210, damping: 17 }}
              >
                <p>{unbroken(truth)}</p>
                <p className="mt-2 text-[17px] tracking-[-0.03em] text-lie">남이 본 나</p>
              </motion.div>
            ) : (
              <motion.div
                key={`echo-${index}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, rotateX: -80, transition: { duration: 0.18 } }}
                transition={{ duration: 0.35, delay: 0.1 }}
                className="origin-top"
              >
                <p className="reflect text-self">{claim}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
