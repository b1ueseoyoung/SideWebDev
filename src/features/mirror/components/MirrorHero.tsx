"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { content } from "../questions";

const REFLECT_MS = 1100;
const REVEAL_MS = 2300;

/** 거울 선 위에는 우기는 말, 아래에는 그 그림자. 그림자가 뒤집히며 남들이 본 모습으로 바뀐다. */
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
  const line = "text-[clamp(1.6rem,7.4vw,2.05rem)] leading-[1.25] font-extrabold tracking-[-0.045em]";

  return (
    <div aria-hidden className="relative py-2 select-none" style={{ perspective: 700 }}>
      <p className="text-[13px] font-semibold text-self">내가 우긴 나</p>
      <div className="mt-1.5 flex min-h-[2.8rem] items-end">
        <AnimatePresence mode="wait">
          <motion.p
            key={index}
            className={line}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            {claim}
          </motion.p>
        </AnimatePresence>
      </div>

      <div className="relative my-2 overflow-hidden">
        <div className="glass-line" />
        <div className="glint absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white to-transparent" />
      </div>

      <div className="flex min-h-[2.8rem] items-start">
        <AnimatePresence mode="wait" initial={false}>
          {revealed ? (
            <motion.p
              key={`truth-${index}`}
              className={`${line} origin-top text-lie`}
              initial={{ opacity: 0, rotateX: 95 }}
              animate={{ opacity: 1, rotateX: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ type: "spring", stiffness: 210, damping: 17 }}
            >
              {truth}
            </motion.p>
          ) : (
            <motion.div
              key={`echo-${index}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, rotateX: -80, transition: { duration: 0.18 } }}
              transition={{ duration: 0.35, delay: 0.1 }}
              className="origin-top"
            >
              <p className={`${line} reflect`}>{claim}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <p className={`mt-1.5 text-[13px] font-semibold text-lie transition-opacity duration-300 ${revealed ? "" : "opacity-35"}`}>남이 본 나</p>
    </div>
  );
}
