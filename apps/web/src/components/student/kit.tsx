"use client";

/* Small building blocks shared by the Part D student screens. */

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { motion } from "motion/react";
import { useId, type ReactNode } from "react";
import type { Tone } from "@/lib/data";
import { shortCourse } from "@/lib/student";
import { ArrowLeft, BrainIcon, ChatIcon, CodeIcon, ExternalIcon, FileIcon, PlayIcon, SearchIcon, ServerIcon } from "../icons";
import { Glass } from "../glass";
import { AnimatedTitle } from "../motion";

/* ───────── page header: big title, muted note, one action ───────── */
export function PageHead({ title, note, back, action, children }: { title: string; note?: ReactNode; back?: { href: string; label: string }; action?: ReactNode; children?: ReactNode }) {
  return (
    <header className={title || note || action ? "mb-6" : "mb-2"}>
      {back && (
        <Link
          href={back.href}
          className="group mb-4 inline-flex min-h-11 items-center gap-2 rounded-pill bg-white/70 py-1.5 pl-1.5 pr-4 text-sm font-bold text-ink/75 backdrop-blur transition-colors hover:bg-white hover:text-ink"
        ><Liquid clear />
          <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-white transition-transform group-hover:-translate-x-0.5">
            <ArrowLeft width={16} height={16} />
          </span>
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {note && (
            <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-sm font-semibold text-muted">
              {note}
            </motion.p>
          )}
          {title && <AnimatedTitle as="h1" text={title} delay={0.05} className="fluid-h1 font-extrabold" />}
        </div>
        {action && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}>
            {action}
          </motion.div>
        )}
      </div>
      {children}
    </header>
  );
}

/** The large title of a list page; `children` stand at its right. */
export function PageTitle({ children, text }: { children?: ReactNode; text: string }) {
  return (
    <header className="flex items-start justify-between gap-4 pt-2 lg:pt-6">
      <AnimatedTitle key={text} as="h1" by="words" text={text} className="text-[clamp(2.5rem,1.4rem+4.4vw,4.75rem)] leading-[1.02]" />
      {children}
    </header>
  );
}

/* ───────── pill tabs with a gliding thumb; scrolls sideways on small screens ───────── */
export function PillTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  counts,
  className = "",
}: {
  tabs: readonly T[];
  value: T;
  onChange: (t: T) => void;
  label: string;
  counts?: Partial<Record<T, number>>;
  className?: string;
}) {
  const id = useId();
  return (
    <div role="tablist" aria-label={label} className={`no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0 ${className}`}>
      {tabs.map((t) => {
        const on = t === value;
        return (
          <button
            key={t}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t)}
            className={`relative min-h-11 shrink-0 rounded-pill px-4 text-sm font-bold transition-colors duration-300 ${on ? "text-white" : "bg-white/70 text-ink/75 hover:bg-white hover:text-ink"}`}
          >
            {on && <motion.span layoutId={`tab-${id}`} className="absolute inset-0 rounded-pill bg-ink shadow-soft" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
            <span className="relative flex items-center gap-2">
              {t}
              {counts?.[t] !== undefined && (
                <span className={`grid h-5 min-w-5 place-items-center rounded-pill px-1.5 text-[11px] ${on ? "bg-brand text-ink" : "bg-ink/10"}`}>{counts[t]}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ───────── card surfaces ───────── */
export function Panel({ children, className = "", as: As = "section", ...rest }: { children: ReactNode; className?: string; as?: "section" | "div" | "article"; "aria-labelledby"?: string; "aria-label"?: string }) {
  return (
    <As className={`wob relative p-5 sm:p-6 ${className}`} {...rest}>
      <Glass most={32} />
      {children}
    </As>
  );
}

const CHIP = {
  brand: "bg-brand-soft text-brand-deep",
  violet: "bg-violet-soft text-violet-deep",
  mint: "bg-mint/40 text-ink",
  danger: "bg-danger/12 text-danger",
  butter: "bg-butter/50 text-ink",
  ink: "bg-ink text-white",
  muted: "bg-ink/5 text-muted",
} as const;
export type ChipTone = keyof typeof CHIP;
export function Chip({ tone = "muted", children, className = "" }: { tone?: ChipTone; children: ReactNode; className?: string }) {
  return <span className={`inline-flex min-h-6 items-center gap-1 whitespace-nowrap rounded-pill px-2.5 text-[11px] font-bold ${CHIP[tone]} ${className}`}>{children}</span>;
}

const DOT: Record<Tone, string> = { dark: "bg-ink", violet: "bg-violet", peach: "bg-brand", mint: "bg-mint" };
export const COURSE_ICON = { code: CodeIcon, brain: BrainIcon, server: ServerIcon, chat: ChatIcon };
export function CourseTag({ id, tone }: { id: string; tone: Tone }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
      <span className={`h-2 w-2 rounded-full ${DOT[tone]}`} aria-hidden />
      {shortCourse(id)}
    </span>
  );
}

export function SearchBox({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  return (
    <label className="relative block min-w-0 flex-1">
      <span className="sr-only">{label}</span>
      <SearchIcon width={18} height={18} className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-12 w-full rounded-pill border-[1.5px] border-line bg-white/80 pl-11 pr-4 text-[15px] font-medium outline-none backdrop-blur transition-[border-color,box-shadow] placeholder:text-muted/80 focus:border-brand focus:shadow-[0_0_0_4px_var(--color-brand-soft)]"
      />
    </label>
  );
}

export function Bar({ value, tone = "brand", className = "", label }: { value: number; tone?: "brand" | "violet" | "mint" | "danger" | "ink"; className?: string; label?: string }) {
  const bg = { brand: "bg-brand", violet: "bg-violet", mint: "bg-success", danger: "bg-danger", ink: "bg-ink" }[tone];
  return (
    <div className={`h-1.5 overflow-hidden rounded-pill bg-ink/8 ${className}`} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <motion.div className={`h-full rounded-pill ${bg}`} initial={{ width: 0 }} animate={{ width: `${Math.min(1, value) * 100}%` }} transition={{ type: "spring", stiffness: 60, damping: 16, delay: 0.15 }} />
    </div>
  );
}

/* File type badge for materials */
const KIND = {
  pdf: { label: "PDF", cls: "bg-blush/60 text-ink", Icon: FileIcon },
  slides: { label: "Slides", cls: "bg-butter/60 text-ink", Icon: FileIcon },
  code: { label: "Code", cls: "bg-violet-soft text-violet-deep", Icon: CodeIcon },
  link: { label: "Link", cls: "bg-sky/40 text-ink", Icon: ExternalIcon },
  video: { label: "Video", cls: "bg-ink text-white", Icon: PlayIcon },
} as const;
export function KindIcon({ kind, size = 44 }: { kind: keyof typeof KIND; size?: number }) {
  const k = KIND[kind];
  return (
    <span className={`grid shrink-0 place-items-center rounded-2xl ${k.cls}`} style={{ width: size, height: size }} aria-label={k.label} role="img">
      <k.Icon width={size * 0.45} height={size * 0.45} />
    </span>
  );
}

/* Stagger container for lists */
export const listVariants = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } } };
export const itemVariants = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 260, damping: 24 } } } as const;
