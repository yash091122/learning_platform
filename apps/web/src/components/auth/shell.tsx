"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { TESTIMONIALS } from "@/lib/catalog";
import { ArrowLeft, GoogleIcon } from "../icons";
import { Sparkle, Star, Trophy } from "../illustrations";
import { Avatar } from "../ui";
import { Button, Tape } from "../kit";
import { Logo } from "../site/shell";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-[linear-gradient(180deg,var(--color-brand-soft),var(--color-app))]">
      <span aria-hidden className="aurora-blob -left-40 -top-40 h-[60vmax] w-[60vmax] bg-brand/50" />
      <span aria-hidden className="grain" />
      <div className="relative grid min-h-dvh lg:grid-cols-[1fr_minmax(0,0.95fr)]">
        <div className="flex flex-col px-5 py-5 sm:px-8">
          <header className="flex items-center justify-between">
            <Logo />
            <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3 text-sm font-bold text-ink/70 hover:bg-white/60 hover:text-ink">
              <ArrowLeft width={16} height={16} /> Back to site
            </Link>
          </header>
          <main id="main" className="flex flex-1 items-center justify-center py-10">
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 140, damping: 20 }}
              className="w-full max-w-[440px] rounded-[36px] border-[1.5px] border-white bg-white/90 p-6 shadow-[0_40px_80px_-40px_rgb(43_45_51/0.45)] backdrop-blur-xl sm:p-9"
            >
              {children}
            </motion.div>
          </main>
          <p className="text-center text-xs text-muted">
            Protected by rate limits and encryption ·{" "}
            <Link href="/privacy" className="underline-offset-2 hover:underline">
              Privacy
            </Link>
          </p>
        </div>
        <AuthArt />
      </div>
    </div>
  );
}

function AuthArt() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % TESTIMONIALS.length), 5000);
    return () => clearInterval(t);
  }, []);
  const t = TESTIMONIALS[i];
  return (
    <aside aria-hidden className="relative m-4 hidden overflow-hidden rounded-[44px] bg-ink text-white lg:block">
      <span className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-violet/40 blur-3xl" />
      <span className="absolute -bottom-24 -left-10 h-80 w-80 rounded-full bg-brand/30 blur-3xl" />
      <Star className="absolute left-[12%] top-[14%] h-10 w-10" />
      <Sparkle className="absolute right-[18%] top-[30%] h-6 w-6" delay={0.5} />

      <div className="relative flex h-full flex-col justify-between p-12">
        <p className="max-w-sm font-hand text-[2.6rem] leading-[1.05] text-brand">you’ve got this. we’ll do the planning.</p>

        <div className="relative mx-auto h-[320px] w-full max-w-[420px]">
          <motion.div
            initial={{ y: 60, rotate: -14, opacity: 0 }}
            animate={{ y: 0, rotate: -6, opacity: 1 }}
            transition={{ type: "spring", stiffness: 100, damping: 14, delay: 0.3 }}
            className="absolute left-0 top-4 w-56 rounded-[26px] bg-brand p-5 text-ink"
          >
            <Tape tone="sky" className="-top-3 left-6 rotate-[-5deg]" />
            <p className="text-xs font-bold uppercase tracking-wider text-ink/60">This week</p>
            <p className="mt-1 text-4xl font-extrabold">3 classes</p>
            <p className="text-sm font-semibold">Mon · Wed · Fri, 7 PM</p>
          </motion.div>
          <motion.div
            initial={{ y: 60, rotate: 16, opacity: 0 }}
            animate={{ y: 0, rotate: 5, opacity: 1 }}
            transition={{ type: "spring", stiffness: 100, damping: 14, delay: 0.45 }}
            className="absolute right-0 top-0 w-48 rounded-[26px] bg-violet p-5 text-ink"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-ink/60">Ready for interviews</p>
            <div className="mt-2 flex items-end gap-1">
              <span className="text-5xl font-extrabold leading-none">76</span>
              <span className="pb-1 text-lg font-bold">%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-pill bg-white/40">
              <motion.div className="h-full rounded-pill bg-ink" initial={{ width: 0 }} animate={{ width: "76%" }} transition={{ delay: 0.9, duration: 1.2, ease: "easeOut" }} />
            </div>
          </motion.div>
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 120, damping: 10, delay: 0.7 }} className="absolute bottom-0 left-1/2 w-40 -translate-x-1/2">
            <Trophy className="w-full animate-float" />
          </motion.div>
        </div>

        <div className="min-h-[132px] rounded-[28px] border border-white/10 bg-white/5 p-6 backdrop-blur">
          <AnimatePresence mode="wait">
            <motion.figure key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }}>
              <blockquote className="text-[15px] leading-relaxed text-white/85">“{t.text}”</blockquote>
              <figcaption className="mt-4 flex items-center gap-3 text-sm">
                <Avatar seed={t.seed} size={32} ring={false} />
                <span>
                  <span className="font-bold">{t.name}</span> <span className="text-white/55">· {t.role}</span>
                </span>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>
      </div>
    </aside>
  );
}

/* ───────── small shared pieces ───────── */
export function AuthHead({ note, title, sub }: { note?: string; title: string; sub?: ReactNode }) {
  return (
    <div className="mb-7">
      {note && <p className="-rotate-2 font-hand text-2xl leading-none text-brand-deep">{note}</p>}
      <h1 className="mt-1 text-[1.9rem] font-extrabold leading-tight tracking-[-0.03em]">{title}</h1>
      {sub && <p className="mt-2 text-[15px] text-ink/65">{sub}</p>}
    </div>
  );
}

export function GoogleButton({ onClick, loading }: { onClick: () => void; loading?: boolean }) {
  return (
    <Button type="button" variant="ghost" className="w-full !bg-white" onClick={onClick} loading={loading}>
      <GoogleIcon width={20} height={20} /> Continue with Google
    </Button>
  );
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-muted" role="separator">
      <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
    </div>
  );
}
