"use client";

import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";

export type EyeSpec = {
  /** Center X/Y in % of character image */
  cx: number;
  cy: number;
  /** Half-width / half-height of visible sclera opening in % of image */
  rx: number;
  ry: number;
  /** Iris radius in % of image width */
  irisR: number;
};

const finePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

const REDUCED = "(prefers-reduced-motion: reduce)";
const readReduced = () => matchMedia(REDUCED).matches;
const subscribeReduced = (cb: () => void) => {
  const mq = matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export function useSceneMotion(stageRef: RefObject<HTMLDivElement | null>) {
  // hydration-safe: matches the server (motion on) first, then updates
  const reduce = useSyncExternalStore(
    subscribeReduced,
    readReduced,
    () => false,
  );
  const rawPx = useMotionValue(0);
  const rawPy = useMotionValue(0);
  const px = useSpring(rawPx, { stiffness: 75, damping: 18 });
  const py = useSpring(rawPy, { stiffness: 75, damping: 18 });

  const cursorX = useMotionValue(-1);
  const cursorY = useMotionValue(-1);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start end", "end start"],
  });

  useEffect(() => {
    if (reduce || !finePointer()) return;
    const onMove = (e: PointerEvent) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      rawPx.set((e.clientX / window.innerWidth - 0.5) * 2);
      rawPy.set((e.clientY / window.innerHeight - 0.5) * 2);
    };
    const onLeave = () => {
      cursorX.set(-1);
      cursorY.set(-1);
      rawPx.set(0);
      rawPy.set(0);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [reduce, cursorX, cursorY, rawPx, rawPy]);

  return { px, py, cursorX, cursorY, scrollYProgress, reduce };
}

export function ParallaxItem({
  depth,
  px,
  py,
  scrollY,
  scrollFactor = 0,
  reduce = false,
  className,
  children,
}: {
  depth: number;
  px: MotionValue<number>;
  py: MotionValue<number>;
  scrollY?: MotionValue<number>;
  scrollFactor?: number;
  reduce?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const x = useTransform(px, (v) => (reduce ? 0 : v * depth));
  const ptrY = useTransform(py, (v) => (reduce ? 0 : v * (depth * 0.55)));
  const y = useTransform(
    [ptrY, ...(scrollY ? [scrollY] : [])],
    (vals: number[]) =>
      reduce
        ? 0
        : vals[0] + (vals[1] !== undefined ? vals[1] * scrollFactor : 0),
  );
  return (
    <motion.div className={className} style={{ x, y }}>
      {children}
    </motion.div>
  );
}

export function EyeSocket({
  eye,
  charAspect,
  tone = "brown",
  cursorX,
  cursorY,
  reduce,
  maxTravelX = 0.23,
  maxTravelY = 0.21,
}: {
  eye: EyeSpec;
  charAspect: number;
  tone?: "brown" | "hazel";
  cursorX: MotionValue<number>;
  cursorY: MotionValue<number>;
  reduce: boolean;
  maxTravelX?: number;
  maxTravelY?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const gid = useId().replace(/:/g, "");
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const tx = useSpring(rawX, { stiffness: 320, damping: 26, mass: 0.3 });
  const ty = useSpring(rawY, { stiffness: 320, damping: 26, mass: 0.3 });

  useEffect(() => {
    if (reduce) {
      rawX.set(0);
      rawY.set(0);
      return;
    }
    const update = () => {
      const cx = cursorX.get();
      const cy = cursorY.get();
      const el = ref.current;
      if (!el || cx < 0 || cy < 0) {
        rawX.set(0);
        rawY.set(0);
        return;
      }
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const ex = rect.left + rect.width / 2;
      const ey = rect.top + rect.height / 2;
      const dx = cx - ex;
      const dy = cy - ey;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) {
        rawX.set(0);
        rawY.set(0);
        return;
      }
      const maxMoveX = rect.width * maxTravelX;
      const maxMoveY = rect.height * maxTravelY;
      const reach = Math.min(1, dist / 220);
      rawX.set((dx / dist) * maxMoveX * reach);
      rawY.set((dy / dist) * maxMoveY * reach);
    };
    const u1 = cursorX.on("change", update);
    const u2 = cursorY.on("change", update);
    return () => {
      u1();
      u2();
    };
  }, [cursorX, cursorY, rawX, rawY, reduce, maxTravelX, maxTravelY]);

  const irisSizePctOfBoxW = (eye.irisR / eye.rx) * 100;
  const irisSizePctOfBoxH = ((eye.irisR * charAspect) / eye.ry) * 100;

  return (
    <span
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[50%]"
      style={{
        left: `${eye.cx}%`,
        top: `${eye.cy}%`,
        width: `${eye.rx * 2}%`,
        height: `${eye.ry * 2}%`,
      }}
    >
      <motion.span
        className="absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2"
        style={{
          x: tx,
          y: ty,
          width: `${irisSizePctOfBoxW}%`,
          height: `${irisSizePctOfBoxH}%`,
        }}
      >
        <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
          <defs>
            <radialGradient id={`iris-${gid}`} cx="42%" cy="38%" r="58%">
              <stop
                offset="0%"
                stopColor={
                  tone === "hazel" ? "rgb(112 118 52)" : "rgb(138 82 44)"
                }
              />
              <stop
                offset="62%"
                stopColor={tone === "hazel" ? "rgb(72 74 30)" : "rgb(82 42 20)"}
              />
              <stop
                offset="92%"
                stopColor={tone === "hazel" ? "rgb(42 40 18)" : "rgb(42 20 10)"}
              />
              <stop offset="100%" stopColor="rgb(24 14 10)" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="48" fill={`url(#iris-${gid})`} />
          <circle cx="50" cy="50" r="24" fill="rgb(16 12 10)" />
          <circle cx="35" cy="34" r="11" fill="white" fillOpacity="0.94" />
          <circle cx="64" cy="64" r="4.5" fill="white" fillOpacity="0.45" />
        </svg>
      </motion.span>
    </span>
  );
}
