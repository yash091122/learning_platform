"use client";

/* What happens after the last button: the page clears (`.auth-page` in app/glass.css) and only its air stays. A thin
   line runs while we wait; then a large "Welcome" rises, letter by letter. */
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useIsClient } from "../kit";
import { burstConfetti } from "../motion";

export type Stage = {
  /** While we wait: shown one after the other if it takes long. */
  lines: string[];
  /** Done: the line under the big word. */
  welcome?: string;
  confetti?: boolean;
} | null;

const WORD = "Welcome";
const START = 0.15; // the form fades first

export function Progress({ stage }: { stage: Stage }) {
  const isClient = useIsClient();
  const done = !!stage?.welcome;
  // an effect, and not `:has()`: Next keeps the page we leave, hidden, and this must not hide the one after it
  const on = !!stage;
  useEffect(() => {
    document.body.classList.toggle("auth-clear", on);
    return () => document.body.classList.remove("auth-clear");
  }, [on]);
  const party = done && stage.confetti;
  useEffect(() => {
    if (!party) return;
    const t = setTimeout(() => burstConfetti(window.innerWidth / 2, window.innerHeight / 2 - 40, 60), 450);
    return () => clearTimeout(t);
  }, [party]);
  if (!isClient) return null;
  return createPortal(
    <AnimatePresence>
      {stage && (
        <motion.div className="auth-moment fixed inset-0 z-50 grid place-items-center overflow-hidden px-5" exit={{ opacity: 0 }}>
          <div className="w-full max-w-[620px] text-center">
            {done ? (
              <div aria-hidden className="[container-type:inline-size]" style={{ "--letters": WORD.length } as CSSProperties}>
                <span className="home-word flex h-[27cqw] items-center justify-center">
                  {WORD.split("").map((c, i) => (
                    <motion.span
                      key={i}
                      className="inline-block"
                      initial={{ y: "60%", opacity: 0, scale: 0.85 }}
                      animate={{ y: "0%", opacity: 1, scale: 1 }}
                      transition={{ type: "spring", stiffness: 150, damping: 15, delay: START + i * 0.05, opacity: { duration: 0.3, delay: START + i * 0.05 } }}
                    >
                      {c}
                    </motion.span>
                  ))}
                </span>
              </div>
            ) : (
              <span aria-hidden className="mx-auto block h-1 w-32 overflow-hidden rounded-pill bg-brand/15">
                <motion.span className="block h-full w-1/2 rounded-pill bg-brand" initial={{ x: "-100%" }} animate={{ x: "200%" }} transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }} />
              </span>
            )}
            <div role="status" className="relative mt-3 h-8 text-lg font-semibold sm:text-xl">
              <Lines key={stage.welcome ?? stage.lines[0]} lines={stage.welcome ? [stage.welcome] : stage.lines} delay={done ? 0.5 : START} />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Lines({ lines, delay }: { lines: string[]; delay: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => Math.min(x + 1, lines.length - 1)), 1500);
    return () => clearInterval(t);
  }, [lines.length]);
  return (
    <AnimatePresence mode="popLayout">
      <motion.p key={i} initial={{ y: 16, opacity: 0, filter: "blur(6px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }} exit={{ y: -16, opacity: 0, filter: "blur(6px)" }} transition={{ duration: 0.4, delay }}>
        {lines[i]}
      </motion.p>
    </AnimatePresence>
  );
}
