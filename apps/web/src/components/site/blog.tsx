"use client";

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { BLOG_CATEGORIES, POSTS } from "@/lib/catalog";
import { shortDate } from "@/lib/site";
import { SearchIcon, ShareIcon } from "../icons";
import { Button, EmptyState } from "../kit";
import { ShareSheet } from "../share";
import { Glass } from "../glass";

const TONE = {
  peach: "bg-[linear-gradient(150deg,var(--color-brand-soft),var(--color-blush))]",
  violet: "bg-[linear-gradient(150deg,white,var(--color-butter))]",
  dark: "bg-[linear-gradient(150deg,var(--color-ink-2),var(--color-ink))] text-white",
  mint: "bg-[linear-gradient(150deg,var(--color-violet-soft),var(--color-butter))]",
} as const;

export function ShareButton({
  title,
  path,
  className = "",
}: {
  title: string;
  path: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        aria-label={`Share “${title}”`}
        onClick={() => setOpen(true)}
        className={`z-10 grid h-11 w-11 place-items-center rounded-full bg-white/90 text-ink ${className}`}
      ><Liquid clear />
        <ShareIcon width={18} height={18} />
      </button>
      <ShareSheet
        open={open}
        onClose={() => setOpen(false)}
        path={path}
        text={`Worth a read: ${title}`}
        card={{
          eyebrow: "Blog",
          title,
          sub: "Placement prep guide",
          tone: "violet",
        }}
      />
    </>
  );
}

export function BlogIndex() {
  const [cat, setCat] = useState<string>("All");
  const [q, setQ] = useState("");
  const s = q.trim().toLowerCase();
  const posts = POSTS.filter(
    (p) =>
      (cat === "All" || p.category === cat) &&
      (!s || `${p.title} ${p.excerpt}`.toLowerCase().includes(s)),
  );
  const [lead, ...rest] = posts;

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          {BLOG_CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              aria-pressed={cat === c}
              className={`relative min-h-11 shrink-0 rounded-pill px-4 text-sm font-bold ${cat === c ? "text-white" : "bg-white/70 hover:bg-white"}`}
            >
              {cat === c && (
                <motion.span
                  layoutId="blog-cat"
                  className="absolute inset-0 rounded-pill bg-ink"
                />
              )}
              <span className="relative">{c}</span>
            </button>
          ))}
        </div>
        <label className="relative sm:w-72">
          <span className="sr-only">Search articles</span>
          <SearchIcon
            width={18}
            height={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search articles"
            className="h-12 w-full rounded-pill border-[1.5px] border-white bg-white/85 pl-11 pr-4 font-medium outline-none focus:border-brand"
          />
        </label>
      </div>

      {lead ? (
        <AnimatePresence mode="popLayout">
          <motion.div
            key={`${cat}-${s}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-8"
          >
            <article
              className={`group relative overflow-hidden rounded-[36px] p-7 sm:p-10 ${TONE[lead.tone]}`}
            >
              <span
                aria-hidden
                className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/20 transition-transform duration-700 group-hover:scale-125"
              />
              <p className="relative text-sm font-bold opacity-75">
                {lead.category} · {lead.mins} min read · {shortDate(lead.date)}
              </p>
              <h2 className="relative mt-3 max-w-2xl text-[clamp(1.7rem,1.2rem+2vw,2.6rem)] font-extrabold leading-[1.08] tracking-[-0.03em]">
                <Link
                  href={`/blog/${lead.slug}`}
                  className="after:absolute after:inset-0"
                >
                  {lead.title}
                </Link>
              </h2>
              <p className="relative mt-3 max-w-xl text-lg opacity-80">
                {lead.excerpt}
              </p>
              <ShareButton
                title={lead.title}
                path={`/blog/${lead.slug}`}
                className="absolute right-5 top-5"
              />
            </article>
            <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((p, i) => (
                <motion.li
                  key={p.slug}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                >
                  <article className="wob group relative flex h-full flex-col rounded-[28px] p-2">
                    <Glass most={28} />
                    <div
                      className={`relative h-28 rounded-[22px] ${TONE[p.tone]}`}
                    >
                      <span className="absolute bottom-3 left-4 font-hand text-2xl opacity-80">
                        {p.category.toLowerCase()}
                      </span>
                      <ShareButton
                        title={p.title}
                        path={`/blog/${p.slug}`}
                        className="absolute right-3 top-3"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="text-lg font-extrabold leading-snug">
                        <Link
                          href={`/blog/${p.slug}`}
                          className="after:absolute after:inset-0 after:rounded-[28px]"
                        >
                          {p.title}
                        </Link>
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm text-muted">
                        {p.excerpt}
                      </p>
                      <p className="mt-auto pt-4 text-xs font-semibold text-muted">
                        {p.mins} min read · {shortDate(p.date)}
                      </p>
                    </div>
                  </article>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>
      ) : (
        <div className="mt-8">
          <EmptyState
            title="No articles match"
            body="Try another word or category."
            action={
              <Button
                variant="dark"
                onClick={() => {
                  setQ("");
                  setCat("All");
                }}
              >
                Show all articles
              </Button>
            }
          />
        </div>
      )}
      <Subscribe />
    </div>
  );
}

export function Subscribe() {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [err, setErr] = useState("");
  return (
    <section
      className="relative mt-16 overflow-hidden rounded-[36px] bg-violet p-7 sm:p-10"
      aria-labelledby="sub-title"
    >
      <span
        aria-hidden
        className="absolute -bottom-16 -right-10 h-56 w-56 rounded-full bg-white/20"
      />
      <div className="relative grid gap-6 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="font-hand text-2xl">one email, every sunday</p>
          <h2
            id="sub-title"
            className="mt-1 text-3xl font-extrabold tracking-tight"
          >
            Placement tips you will actually read
          </h2>
        </div>
        {state === "done" ? (
          <motion.p
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="rounded-[22px] bg-white p-5 font-bold"
            role="status"
          >
            You are subscribed ✦ Check your inbox to confirm.
          </motion.p>
        ) : (
          <form
            noValidate
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={async (e) => {
              e.preventDefault();
              const v = String(
                new FormData(e.currentTarget).get("email") ?? "",
              );
              if (!/^\S+@\S+\.\S+$/.test(v))
                return setErr("Enter a valid email");
              setErr("");
              setState("busy");
              await new Promise((r) => setTimeout(r, 600));
              setState("done");
            }}
          >
            <div className="flex-1">
              <label htmlFor="sub-email" className="sr-only">
                Email
              </label>
              <input
                id="sub-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@college.edu"
                aria-invalid={!!err || undefined}
                aria-describedby={err ? "sub-err" : undefined}
                className="h-14 w-full rounded-pill border-[1.5px] border-white bg-white px-5 font-medium outline-none focus:border-ink"
              />
              {err && (
                <p
                  id="sub-err"
                  role="alert"
                  className="mt-1.5 pl-4 text-sm font-semibold text-ink"
                >
                  {err}
                </p>
              )}
            </div>
            <Button
              type="submit"
              variant="dark"
              size="lg"
              loading={state === "busy"}
            >
              Subscribe
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}
