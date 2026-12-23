"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { CATEGORIES, coursesByTutor, TUTORS } from "@/lib/catalog";
import { SearchIcon, StarIcon } from "../icons";
import { Avatar } from "../ui";
import { Button, EmptyState, Tape } from "../kit";

const TINTS = ["bg-brand-soft", "bg-violet-soft", "bg-mint/40", "bg-butter/50", "bg-blush/40", "bg-sky/40"];
const TAPES = ["butter", "blush", "sky", "mint"] as const;

export function TutorDirectory() {
  const [q, setQ] = useState("");
  const [subject, setSubject] = useState<string | null>(null);
  const list = TUTORS.filter(
    (t) => t.approved && (!subject || t.subjects.includes(subject as never)) && t.name.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const subjects = CATEGORIES.filter((c) => TUTORS.some((t) => t.approved && t.subjects.includes(c)));

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <label className="relative lg:w-80">
          <span className="sr-only">Search tutors by name</span>
          <SearchIcon width={20} height={20} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name"
            className="h-12 w-full rounded-pill border-[1.5px] border-white bg-white/85 pl-13 pr-5 font-medium outline-none focus:border-brand"
          />
        </label>
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Filter by subject">
          {[null, ...subjects].map((s) => {
            const on = subject === s;
            return (
              <button
                key={s ?? "all"}
                onClick={() => setSubject(s)}
                aria-pressed={on}
                className={`relative min-h-11 shrink-0 rounded-pill px-4 text-sm font-bold ${on ? "text-white" : "bg-white/70 hover:bg-white"}`}
              >
                {on && <motion.span layoutId="tutor-sub" className="absolute inset-0 rounded-pill bg-ink" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                <span className="relative">{s ?? "All subjects"}</span>
              </button>
            );
          })}
        </div>
      </div>

      {list.length ? (
        <motion.ul layout className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.map((t, i) => (
              <motion.li
                key={t.slug}
                layout
                initial={{ opacity: 0, y: 40, rotate: 0 }}
                animate={{ opacity: 1, y: 0, rotate: i % 3 === 1 ? 1.2 : -1.2 }}
                exit={{ opacity: 0, scale: 0.9 }}
                whileHover={{ rotate: 0, y: -6 }}
                transition={{ type: "spring", stiffness: 160, damping: 18 }}
                className="relative rounded-[10px] bg-white p-3 pb-5 shadow-[0_24px_50px_-30px_rgb(43_45_51/0.55)]"
              >
                <Tape tone={TAPES[i % 4]} className="-top-3 left-1/2 -translate-x-1/2 -rotate-2" />
                <div className={`relative grid aspect-[5/4] place-items-center rounded-[6px] ${TINTS[i % TINTS.length]}`}>
                  <Avatar seed={t.avatarSeed} size={116} ring={false} label={t.name} />
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-pill bg-white px-2.5 py-1 text-xs font-bold">
                    <StarIcon width={12} height={12} className="text-warning" /> {t.rating}
                  </span>
                  <span className="absolute bottom-3 right-3 rounded-pill bg-ink px-2.5 py-1 text-xs font-bold text-white">{t.years} yrs</span>
                </div>
                <div className="px-2">
                  <h2 className="mt-4 text-lg font-extrabold">
                    <Link href={`/tutors/${t.slug}`} className="after:absolute after:inset-0">
                      {t.name}
                    </Link>
                  </h2>
                  <p className="font-hand text-xl leading-tight text-brand-deep">{t.headline}</p>
                  <p className="mt-2 text-sm text-muted">{t.background[0]}</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {t.subjects.map((s) => (
                      <li key={s} className="rounded-pill bg-app px-2.5 py-1 text-xs font-bold">
                        {s}
                      </li>
                    ))}
                    <li className="rounded-pill px-1 py-1 text-xs font-semibold text-muted">{coursesByTutor(t.slug).length} courses</li>
                  </ul>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      ) : (
        <div className="mt-10">
          <EmptyState
            title="No tutors match"
            body="Try another name or subject."
            action={
              <Button
                variant="dark"
                onClick={() => {
                  setQ("");
                  setSubject(null);
                }}
              >
                Show all tutors
              </Button>
            }
          />
        </div>
      )}
    </div>
  );
}
