"use client";

/* What the student, tutor and admin homes are made of: one open screen, the thing that matters now in large lettering,
   a big word behind a drawing (the landing's days of the week), then a few open columns under hairlines. No cards. */
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { useNow, useStored } from "@/lib/use-now";
import { Art } from "./art";
import { CloseIcon } from "./icons";
import { AnimatedTitle, ParallaxLayer, ParallaxStage, RollingDigits, ScrollFloat } from "./motion";

export const RISE = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 150, damping: 20 } } } as const;
export const stagger = (delay = 0) => ({ hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: delay } } });

const pad = (n: number) => String(n).padStart(2, "0");
/** 19:00 → 7 PM */
export const to12 = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${pad(m)}` : ""} ${h < 12 ? "AM" : "PM"}`;
};

/** `children` sit on the right, `note` follows the date. */
export function HomeHeader({ hello, note, children }: { hello: string; note?: ReactNode; children?: ReactNode }) {
  const now = useNow(60_000);
  return (
    <header className="flex min-h-14 items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="truncate font-sans! text-xl font-semibold! tracking-tight! sm:text-2xl">{hello}</h1>
        <p className="min-h-5 text-sm text-muted">
          {now > 0 && new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(now)}
          {now > 0 && note}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </header>
  );
}

/** One quiet line of news, until it is dismissed. `store` remembers that it was. */
export function QuietNote({ store, children }: { store: string; children: ReactNode }) {
  const [hidden, setHidden, ready] = useStored(store, false);
  return (
    <AnimatePresence initial={false}>
      {ready && !hidden && (
        <motion.div role="status" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ type: "spring", stiffness: 240, damping: 30 }} className="overflow-hidden">
          <p className="mt-3 flex w-fit max-w-full items-center gap-3 rounded-3xl bg-white/70 py-1 pl-4 pr-1 text-sm">
            <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-warning" />
            <span className="min-w-0">{children}</span>
            <button onClick={() => setHidden(true)} aria-label="Dismiss" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-brand-soft hover:text-ink">
              <CloseIcon width={16} height={16} />
            </button>
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Room for the drawing in a hero's `word`: in the gap of "10 hr", after "Sent". */
export const bigWord = (word: string) => (word.includes(" ") ? word.replace(" ", "  ") : `${word}  `);

/** What matters now. `children` is the text under the title, `actions` the button and what stands beside it. */
export function HomeHero({ eyebrow, title, as, children, actions, word, art }: { eyebrow: ReactNode; title: string; /** h1 where no HomeHeader stands above it. */ as?: "h1"; children: ReactNode; actions?: ReactNode; word: string; art: string }) {
  return (
    <ParallaxStage className="grid items-center gap-x-6 gap-y-2 py-4 lg:min-h-[min(56dvh,540px)] lg:grid-cols-12">
      <motion.section aria-labelledby="now" variants={stagger(0.15)} initial="hidden" animate="show" className="relative z-10 lg:col-span-6">
        <motion.div variants={RISE} className="flex min-h-7 items-center gap-3 font-semibold text-muted">
          {eyebrow}
        </motion.div>
        <AnimatedTitle key={title} as={as} id="now" text={title} by="words" delay={0.15} className="mt-3 text-[clamp(2.4rem,1.2rem+4.4vw,4.75rem)] leading-[1.02] [overflow-wrap:anywhere]" />
        <motion.div variants={RISE} className="mt-4 text-lg text-muted">
          {children}
        </motion.div>
        {actions && (
          <motion.div variants={RISE} className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            {actions}
          </motion.div>
        )}
      </motion.section>
      <BigWord word={word} art={art} />
    </ParallaxStage>
  );
}

export function StartsIn({ ms }: { ms: number }) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const clock = `${s >= 3600 ? `${pad(Math.floor(s / 3600))}:` : ""}${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  return (
    <p className="font-semibold">
      <span className="mr-2 font-normal text-muted">Starts in</span>
      <span className="text-xl">
        <RollingDigits value={clock} />
      </span>
      <span className="sr-only">about {Math.ceil(s / 60)} minutes</span>
    </p>
  );
}

/* As large as there is room for. The drawing stands in the gap after the first part ("7 PM", "2 live"), or in the middle. */
function BigWord({ word, art }: { word: string; art: string }) {
  const gap = word.indexOf(" ");
  const at = gap < 0 ? 0.5 : (gap + word.lastIndexOf(" ") + 1) / 2 / word.length;
  return (
    <div
      aria-hidden
      className="home-stage relative order-first mx-auto w-full max-w-[420px] select-none lg:order-none lg:col-span-6 lg:max-w-none"
      style={{ "--letters": Math.max(4, word.length), "--gap": `${10 + at * 80}%` } as CSSProperties}
    >
      <ParallaxLayer depth={-14} className="absolute inset-0 grid place-items-center">
        <AnimatePresence mode="popLayout">
          <motion.span key={word} exit={{ opacity: 0, y: -60 }} variants={stagger(0.1)} initial="hidden" animate="show" className="home-word">
            {word.split("").map((c, i) => (
              <motion.span key={i} className="inline-block whitespace-pre" variants={{ hidden: { opacity: 0, y: "45%", scale: 0.8 }, show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 110, damping: 15 } } }}>
                {c}
              </motion.span>
            ))}
          </motion.span>
        </AnimatePresence>
      </ParallaxLayer>
      <ParallaxLayer depth={20} className="absolute inset-0 block">
        <span className="home-front">
          <ScrollFloat speed={-30}>
            <motion.span className="block" initial={{ opacity: 0, y: -220, rotate: -34, scale: 0.6 }} animate={{ opacity: 1, y: 0, rotate: -6, scale: 1 }} transition={{ type: "spring", stiffness: 90, damping: 12, delay: 0.45 }}>
              <Art name={art} className="animate-float home-art" />
            </motion.span>
          </ScrollFloat>
        </span>
      </ParallaxLayer>
    </div>
  );
}

export function Heading({ id, href, children }: { id: string; href?: string; children: string }) {
  return (
    <div className="flex min-h-11 items-center justify-between">
      <h2 id={id} className="text-xl sm:text-2xl">
        {children}
      </h2>
      {href && (
        <Link href={href} aria-label={`See all: ${children}`} className="-mr-3 inline-flex min-h-11 items-center rounded-pill px-3 text-sm font-semibold text-muted transition-colors hover:text-ink">
          See all
        </Link>
      )}
    </div>
  );
}

const COLS = { 3: "md:grid-cols-3", 4: "sm:grid-cols-2 xl:grid-cols-4" } as const;
/** Open columns, each under a hairline. */
export function Columns({ cols = 3, children }: { cols?: keyof typeof COLS; children: ReactNode }) {
  return (
    <motion.ul variants={stagger()} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.15 }} className={`mt-2 grid grid-cols-1 gap-x-6 md:mt-4 ${COLS[cols]}`}>
      {children}
    </motion.ul>
  );
}

/** One of them; its line fills with red under the pointer. */
export function Column({ href, className = "", children }: { href?: string; className?: string; children: ReactNode }) {
  const box = `group relative block border-t border-ink/10 py-5 ${className}`;
  return (
    <motion.li variants={RISE}>
      {href ? (
        <Link href={href} className={box}>
          <span aria-hidden className="absolute inset-x-0 top-[-1px] h-[2px] origin-left scale-x-0 bg-brand transition-transform duration-500 ease-out-soft group-hover:scale-x-100" />
          {children}
        </Link>
      ) : (
        <div className={box}>{children}</div>
      )}
    </motion.li>
  );
}

export type Todo = { href: string; art: string; title: string; meta?: ReactNode; /** How many there are. */ n?: number; urgent?: boolean };
/** Things to do: a drawing, and what it is about. */
export function Todos({ items, cols }: { items: Todo[]; cols?: keyof typeof COLS }) {
  if (!items.length) return <p className="mt-4 text-muted">All caught up. Nice work!</p>;
  return (
    <Columns cols={cols}>
      {items.map((it) => (
        <Column key={it.href + it.title} href={it.href} className="flex! min-h-24 items-center gap-4">
          <Art name={it.art} className="w-14 shrink-0 transition-transform duration-500 ease-spring group-hover:-translate-y-1 group-hover:-rotate-12 group-hover:scale-110" />
          <span className="min-w-0 flex-1">
            {it.n !== undefined && <span className={`block font-head text-3xl font-extrabold leading-tight tracking-tight ${it.urgent ? "text-danger" : ""}`}>{it.n}</span>}
            <span className={it.n === undefined ? "line-clamp-2 font-semibold leading-snug" : "block text-sm leading-snug text-muted"}>{it.title}</span>
            {it.meta && <span className="mt-1 block text-sm text-muted">{it.meta}</span>}
          </span>
        </Column>
      ))}
    </Columns>
  );
}
