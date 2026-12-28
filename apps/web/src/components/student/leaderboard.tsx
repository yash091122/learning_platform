"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { BOY, GIRL } from "@/lib/avatars";
import { leaderboard } from "@/lib/student";
import { useStored } from "@/lib/use-now";
import { Avatar, Toggle } from "../ui";

/* Rating of students (P2): only shown to students who opt in */
export function Leaderboard() {
  const [optIn, setOptIn] = useStored("leaderboard-opt-in", false);
  const [showAll, setShowAll] = useState(false);
  const rows = showAll ? leaderboard : leaderboard.slice(0, 5);
  return (
    <section aria-labelledby="lb" className="relative overflow-hidden rounded-card bg-ink p-5 text-white sm:p-6">
      <span aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet/30 blur-3xl" />
      <div className="relative flex items-center justify-between gap-3">
        <div>
          <h2 id="lb" className="text-xl font-extrabold tracking-tight">
            Batch leaderboard
          </h2>
          <p className="text-xs text-white/55">Points from attendance, tests and assignments</p>
        </div>
        <Toggle on={optIn} onChange={() => setOptIn(!optIn)} label="Show me on the leaderboard" />
      </div>
      <AnimatePresence mode="wait" initial={false}>
        {optIn ? (
          <motion.ol key="on" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="relative mt-4 space-y-1.5">
            {rows.map((r, i) => (
              <motion.li
                key={r.name}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className={`flex items-center gap-3 rounded-pill p-1.5 pr-4 ${r.me ? "bg-brand text-ink" : "bg-white/[0.06]"}`}
              >
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold ${i < 3 ? "bg-butter text-ink" : r.me ? "bg-ink text-white" : "bg-white/10"}`}>{i + 1}</span>
                <Avatar seed={r.girl ? GIRL(r.seed) : BOY(r.seed)} size={30} ring={false} />
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{r.me ? "You" : r.name}</span>
                <span className="text-sm font-extrabold tabular-nums">{r.pts.toLocaleString("en-IN")}</span>
              </motion.li>
            ))}
            <li>
              <button onClick={() => setShowAll(!showAll)} className="mt-1 min-h-11 w-full rounded-pill text-sm font-bold text-white/70 hover:bg-white/5 hover:text-white">
                {showAll ? "Show top 5" : "Show top 10"}
              </button>
            </li>
          </motion.ol>
        ) : (
          <motion.p key="off" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative mt-4 rounded-[20px] bg-white/[0.06] p-4 text-sm text-white/75">
            You are hidden from the leaderboard. Turn it on to see where you stand and let batchmates see your name and points.
          </motion.p>
        )}
      </AnimatePresence>
    </section>
  );
}
