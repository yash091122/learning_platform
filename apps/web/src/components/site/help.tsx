"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { HELP_FAQ } from "@/lib/catalog";
import { SearchIcon } from "../icons";
import { ButtonLink, EmptyState } from "../kit";

export function HelpCenter() {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [votes, setVotes] = useState<Record<string, "yes" | "no">>({});
  const s = q.trim().toLowerCase();
  const groups = HELP_FAQ.filter((g) => !topic || g.topic === topic)
    .map((g) => ({ ...g, items: g.items.filter((i) => !s || `${i.q} ${i.a}`.toLowerCase().includes(s)) }))
    .filter((g) => g.items.length);

  return (
    <div className="mx-auto max-w-3xl px-5 sm:px-8">
      <label className="relative block">
        <span className="sr-only">Search help articles</span>
        <SearchIcon width={22} height={22} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search: refund, recording, certificate…"
          className="h-16 w-full rounded-pill border-[1.5px] border-white bg-white/90 pl-14 pr-6 text-lg font-medium shadow-[0_20px_40px_-26px_rgb(43_45_51/0.5)] outline-none focus:border-brand"
        />
      </label>
      <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
        {[null, ...HELP_FAQ.map((g) => g.topic)].map((t) => (
          <button
            key={t ?? "all"}
            onClick={() => setTopic(t)}
            aria-pressed={topic === t}
            className={`relative min-h-11 shrink-0 rounded-pill px-4 text-sm font-bold ${topic === t ? "text-white" : "bg-white/70 hover:bg-white"}`}
          >
            {topic === t && <motion.span layoutId="help-topic" className="absolute inset-0 rounded-pill bg-ink" />}
            <span className="relative">{t ?? "All topics"}</span>
          </button>
        ))}
      </div>

      <div className="mt-10 space-y-10">
        {groups.length ? (
          groups.map((g) => (
            <section key={g.topic} aria-labelledby={`h-${g.topic}`}>
              <h2 id={`h-${g.topic}`} className="mb-3 font-hand text-3xl text-brand-deep">
                {g.topic.toLowerCase()}
              </h2>
              <ul className="space-y-2">
                {g.items.map((it) => {
                  const on = open === it.q;
                  return (
                    <li key={it.q} className="overflow-hidden rounded-[24px] border-[1.5px] border-white bg-white/80">
                      <button aria-expanded={on} onClick={() => setOpen(on ? null : it.q)} className="flex min-h-14 w-full items-center gap-3 px-5 py-3 text-left font-bold">
                        <span className="flex-1">{it.q}</span>
                        <motion.span animate={{ rotate: on ? 90 : 0 }} className="text-brand-deep" aria-hidden>
                          →
                        </motion.span>
                      </button>
                      <AnimatePresence initial={false}>
                        {on && (
                          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                            <div className="px-5 pb-5">
                              <p className="leading-relaxed text-ink/75">{it.a}</p>
                              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                                {votes[it.q] ? (
                                  <motion.span initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="font-semibold text-muted" role="status">
                                    {votes[it.q] === "yes" ? "Glad it helped ✦" : "Sorry about that. Contact us below and we will sort it out."}
                                  </motion.span>
                                ) : (
                                  <>
                                    <span className="font-semibold text-muted">Was this helpful?</span>
                                    {(["yes", "no"] as const).map((v) => (
                                      <button key={v} onClick={() => setVotes((x) => ({ ...x, [it.q]: v }))} className="min-h-9 rounded-pill bg-app px-3 font-bold capitalize hover:bg-brand-soft">
                                        {v === "yes" ? "👍 Yes" : "👎 No"}
                                      </button>
                                    ))}
                                  </>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        ) : (
          <EmptyState title="No answers for that yet" body="Ask us directly. We usually reply within a few hours." action={<ButtonLink href="/contact">Contact support</ButtonLink>} />
        )}
      </div>

      <div className="mt-16 flex flex-col items-center gap-4 rounded-[32px] bg-ink p-8 text-center text-white">
        <p className="font-hand text-2xl text-brand">still stuck?</p>
        <p className="text-xl font-extrabold">Talk to a real person</p>
        <ButtonLink href="/contact" arrow>
          Contact support
        </ButtonLink>
      </div>
    </div>
  );
}
