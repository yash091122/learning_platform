"use client";

/* Tutor menu: the way into pages that are not in the 5-tab mobile bar. */

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BookIcon, ChartIcon, ChatIcon, ChevronRight, LogoutIcon, SettingsIcon, TargetIcon, UserIcon, UsersIcon } from "../icons";
import { Button, Dialog } from "../kit";
import { Counter } from "../motion";
import { Avatar } from "../ui";
import { adminNotes, ME, tutorBatches, tutorCourses } from "@/lib/tutor";
import { Glass } from "../glass";

type Item = { href: string; label: string; Icon: typeof UserIcon; tone: string };
const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "Teaching",
    items: [
      { href: "/tutor/courses", label: "My courses", Icon: BookIcon, tone: "bg-brand-soft text-brand-deep" },
      { href: "/tutor/batches", label: "Batches", Icon: UsersIcon, tone: "bg-violet-soft text-violet-deep" },
      { href: "/tutor/tests", label: "Tests", Icon: TargetIcon, tone: "bg-mint/40 text-ink" },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/tutor/earnings", label: "Earnings", Icon: ChartIcon, tone: "bg-butter/60 text-ink" },
      { href: "/tutor/settings", label: "Settings", Icon: SettingsIcon, tone: "bg-ink/5 text-ink" },
      { href: "/help", label: "Help and support", Icon: ChatIcon, tone: "bg-sky/40 text-ink" },
    ],
  },
];

export function TutorMenu() {
  const router = useRouter();
  const [out, setOut] = useState(false);
  const stats = [
    { v: tutorCourses.filter((c) => c.status === "published").length, l: "Live courses" },
    { v: tutorBatches.filter((b) => b.status === "ongoing").length, l: "Batches now" },
    { v: ME.rating, l: "Rating", d: 1 },
  ];
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <motion.section
        initial={{ opacity: 0, scale: 0.94, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 140, damping: 16 }}
        className="h-fit rounded-[36px] border-[1.5px] border-violet-deep bg-violet-soft p-6 sm:p-8 lg:col-span-5"
      >
        <motion.span initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.2 }} className="inline-block rounded-full bg-white/70 p-1.5">
          <Avatar seed={ME.avatarSeed} size={88} ring={false} label={`${ME.name}'s photo`} />
        </motion.span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">{ME.name}</h1>
        <p className="font-medium text-ink/75">{ME.headline}</p>
        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          {stats.map((s, i) => (
            <motion.div key={s.l} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.1 }} className="rounded-3xl bg-white/70 px-2 py-4">
              <p className="text-3xl font-extrabold">{s.d ? s.v.toFixed(1) : <Counter value={s.v} />}</p>
              <p className="text-xs font-semibold text-muted">{s.l}</p>
            </motion.div>
          ))}
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Link href={`/tutors/${ME.slug}`} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-pill bg-ink px-6 font-bold text-white"><Liquid />
            <UserIcon width={18} height={18} /> Public page
          </Link>
          <button onClick={() => setOut(true)} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-pill bg-white/70 px-6 font-bold hover:bg-white"><Liquid clear />
            <LogoutIcon width={18} height={18} /> Log out
          </button>
        </div>
      </motion.section>

      <div className="space-y-5 lg:col-span-7">
        {GROUPS.map((g, gi) => (
          <section key={g.title} aria-labelledby={`tg-${gi}`}>
            <h2 id={`tg-${gi}`} className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-muted">
              {g.title}
            </h2>
            <div className="wob relative">
              <Glass most={28} />
              <motion.ul initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04, delayChildren: 0.15 + gi * 0.1 } } }} className="overflow-hidden rounded-[28px]">
                {g.items.map(({ href, label, Icon, tone }) => (
                  <motion.li key={href} variants={{ hidden: { opacity: 0, x: 20 }, show: { opacity: 1, x: 0 } }} className="border-b border-line last:border-0">
                    <Link href={href} className="group flex min-h-16 items-center gap-4 px-4 transition-colors hover:bg-white">
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${tone}`}>
                        <Icon width={18} height={18} />
                      </span>
                      <span className="flex-1 font-bold">{label}</span>
                      <ChevronRight width={18} height={18} className="text-muted transition-transform group-hover:translate-x-1" />
                    </Link>
                  </motion.li>
                ))}
              </motion.ul>
            </div>
          </section>
        ))}
        <section aria-labelledby="tg-team">
          <h2 id="tg-team" className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-muted">
            From the team
          </h2>
          <ul className="divide-y divide-ink/10 px-1">
            {adminNotes.map((a) => (
              <li key={a.id} className="py-3">
                {a.text} <span className="whitespace-nowrap text-sm text-muted">{a.ago}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <Dialog open={out} onClose={() => setOut(false)} title="Log out?">
        <p className="text-muted">Your drafts are saved. You can log back in any time.</p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setOut(false)}>
            Stay
          </Button>
          <Button variant="dark" onClick={() => router.push("/login")}>
            Log out
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
