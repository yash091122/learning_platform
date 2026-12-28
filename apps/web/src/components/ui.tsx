"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { avatarSrc } from "@/lib/avatars";
import { motion } from "motion/react";
import { useEffect, useId, useState } from "react";
import { ArrowRight } from "./icons";

const spring = { type: "spring", stiffness: 420, damping: 28 } as const;

/* ───────── Avatar: illustrated portrait from /public/avatars ───────── */
const BG = ["var(--color-violet-soft)", "var(--color-brand-soft)", "var(--color-butter)", "var(--color-blush)", "var(--color-sky)"];

export function Avatar({ seed = 0, size = 48, ring = true, label }: { seed?: number; size?: number; ring?: boolean; label?: string }) {
  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden rounded-full ${ring ? "ring-[3px] ring-white" : ""}`}
      style={{ width: size, height: size, background: BG[seed % BG.length] }}
    >
      <Image src={avatarSrc(seed)} alt={label ?? ""} aria-hidden={label ? undefined : true} width={size} height={size} sizes={`${size}px`} className="h-full w-full object-cover" />
    </span>
  );
}

/* Avatars fan out on hover */
export function AvatarStack({ seeds, extra, size = 40, dark }: { seeds: number[]; extra?: number; size?: number; dark?: boolean }) {
  return (
    <motion.div className="flex items-center" initial="rest" whileHover="fan" animate="rest">
      <div className="flex">
        {seeds.map((s, i) => (
          <motion.span
            key={i}
            style={{ zIndex: seeds.length - i, marginLeft: i ? -12 : 0 }}
            variants={{
              rest: { x: 0, y: 0, rotate: 0 },
              fan: { x: i * 8, y: i % 2 ? 2 : -4, rotate: (i - 1) * 8 },
            }}
            transition={spring}
          >
            <Avatar seed={s} size={size} />
          </motion.span>
        ))}
      </div>
      {extra ? (
        <motion.span
          variants={{ rest: { x: 0 }, fan: { x: seeds.length * 8 } }}
          transition={spring}
          className={`ml-2 text-sm font-bold ${dark ? "text-white" : "text-ink"}`}
        >
          +{extra}
        </motion.span>
      ) : null}
    </motion.div>
  );
}

/* ───────── Circle arrow button: springy hover, ring spins, arrow shoots through ───────── */
export function ArrowButton({
  href,
  label,
  variant = "dark",
  size = 64,
  disabled,
  pulse,
  onClick,
}: {
  href: string;
  label: string;
  variant?: "dark" | "light";
  size?: number;
  disabled?: boolean;
  pulse?: boolean;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const fill = variant === "dark" ? "bg-ink text-white" : "bg-white text-ink";
  const ring = variant === "dark" ? "border-white/80" : "border-brand";
  const inner = (
    <motion.span className="relative block h-full w-full" initial="rest" whileHover="hover" whileTap="tap" animate="rest">
      {pulse && (
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full bg-white/50"
          animate={{ scale: [1, 1.7], opacity: [0.6, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
        />
      )}
      <motion.span
        aria-hidden
        className={`absolute -inset-1.5 rounded-full border-[3px] ${ring} border-b-transparent border-r-transparent`}
        variants={{ rest: { rotate: -30 }, hover: { rotate: 330 }, tap: { rotate: 330 } }}
        transition={{ type: "spring", stiffness: 80, damping: 14 }}
      />
      <motion.span
        className={`relative grid h-full w-full place-items-center overflow-hidden rounded-full ${fill} shadow-soft`}
        variants={{ rest: { scale: 1 }, hover: { scale: 0.92 }, tap: { scale: 0.8 } }}
        transition={spring}
      >
        <motion.span
          className="grid place-items-center"
          variants={{ rest: { x: 0 }, hover: { x: [0, 28, -28, 0] } }}
          transition={{ duration: 0.55, times: [0, 0.45, 0.46, 1], ease: "easeInOut" }}
        >
          <ArrowRight />
        </motion.span>
      </motion.span>
    </motion.span>
  );
  if (disabled) {
    return (
      <span aria-disabled className="relative inline-block opacity-50" style={{ width: size, height: size }}>
        {inner}
        <span className="sr-only">{label}</span>
      </span>
    );
  }
  return (
    <Link href={href} aria-label={label} onClick={onClick} className="relative inline-block shrink-0 rounded-full" style={{ width: size, height: size }}>
      {inner}
    </Link>
  );
}

/* ───────── LIVE badge with pulsing dot ───────── */
export function LiveBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-pill bg-live px-2.5 py-1 text-[11px] font-extrabold tracking-wider text-white ${className}`}>
      <span className="relative h-1.5 w-1.5">
        <motion.span
          className="absolute inset-0 rounded-full bg-white"
          animate={{ scale: [1, 2.6], opacity: [0.8, 0] }}
          transition={{ duration: 1.3, repeat: Infinity, ease: "easeOut" }}
        />
        <span className="absolute inset-0 rounded-full bg-white" />
      </span>
      LIVE
    </span>
  );
}

/* ───────── Segmented pill toggle: thumb glides with a shared-layout spring ───────── */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const id = useId();
  return (
    <div role="tablist" aria-label={label} className="relative flex rounded-pill bg-brand-soft p-1">
      {options.map((o) => (
        <button
          key={o}
          role="tab"
          aria-selected={o === value}
          onClick={() => onChange(o)}
          className={`relative min-h-11 flex-1 whitespace-nowrap rounded-pill px-4 text-sm font-semibold transition-colors duration-300 ${o === value ? "text-white" : "text-ink"}`}
        >
          {o === value && (
            <motion.span
              layoutId={`seg-${id}`}
              className="absolute inset-0 rounded-pill bg-ink shadow-soft"
              transition={{ type: "spring", stiffness: 500, damping: 34 }}
            />
          )}
          <span className="relative">{o}</span>
        </button>
      ))}
    </div>
  );
}

/* ───────── Glass switch (liquidglass.onemorethink.dev): the knob swells into a lens as it crosses ───────── */
const GlassSwitch = dynamic(() => import("./liquid-glass/controls/Switch"));

/* it is painted on a canvas, which takes a colour but not a token */
const switchColor = () => (typeof window === "undefined" ? undefined : getComputedStyle(document.documentElement).getPropertyValue("--color-press").trim());

export function Toggle({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  const [shown, setShown] = useState(on);
  /* follows `on`, and slides back when the change was not taken (or waits for a code or password) */
  useEffect(() => {
    if (shown === on) return;
    const t = setTimeout(() => setShown(on));
    return () => clearTimeout(t);
  }, [shown, on]);
  return (
    <label className="relative inline-flex h-8 w-16 shrink-0 items-center">
      <span className="sr-only">{label}</span>
      <GlassSwitch
        label=""
        color={switchColor()}
        checked={shown}
        onChange={(next) => {
          setShown(next);
          onChange();
        }}
      />
    </label>
  );
}
