"use client";

/* Profile hub: the way into every page that is not in the 5-tab mobile bar. */

import { Liquid } from "@/components/liquid-glass";
import Link from "next/link";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AwardIcon,
  BellIcon,
  BrainIcon,
  ChartIcon,
  ChatIcon,
  ChecklistIcon,
  ChevronRight,
  FileIcon,
  HeartIcon,
  LogoutIcon,
  SettingsIcon,
  TargetIcon,
  UserIcon,
  VideoIcon,
} from "@/components/icons";
import { Star } from "@/components/illustrations";
import { Button, Dialog } from "@/components/kit";
import { AnimatedTitle, Counter } from "@/components/motion";
import { useNotifications } from "@/components/student/header-tools";
import { Avatar } from "@/components/ui";
import { courses, student } from "@/lib/data";
import { certificates, streak } from "@/lib/student";
import { Glass } from "@/components/glass";

type Item = { href: string; label: string; Icon: typeof UserIcon; tone: string; badge?: number };

export function ProfileView() {
  const router = useRouter();
  const { unread } = useNotifications();
  const [out, setOut] = useState(false);

  const STATS = [
    { v: courses.filter((c) => c.status !== "upcoming").length, l: "Courses" },
    { v: certificates.filter((c) => c.earned).length, l: "Certificates" },
    { v: streak.days, l: "Day streak" },
  ];
  const GROUPS: { title: string; items: Item[] }[] = [
    {
      title: "Learning",
      items: [
        { href: "/dashboard/recordings", label: "Recordings", Icon: VideoIcon, tone: "bg-violet-soft text-violet-deep" },
        { href: "/dashboard/materials", label: "Materials", Icon: FileIcon, tone: "bg-brand-soft text-brand-deep" },
        { href: "/dashboard/assignments", label: "Assignments", Icon: ChecklistIcon, tone: "bg-butter/60 text-ink" },
        { href: "/dashboard/tests", label: "Tests", Icon: TargetIcon, tone: "bg-mint/40 text-ink" },
        { href: "/dashboard/progress", label: "Progress", Icon: ChartIcon, tone: "bg-sky/40 text-ink" },
        { href: "/dashboard/certificates", label: "Certificates", Icon: AwardIcon, tone: "bg-blush/60 text-ink" },
      ],
    },
    {
      title: "AI practice",
      items: [
        { href: "/dashboard/interview", label: "Mock interview", Icon: BrainIcon, tone: "bg-violet-soft text-violet-deep" },
        { href: "/dashboard/resume", label: "Resume review", Icon: FileIcon, tone: "bg-brand-soft text-brand-deep" },
      ],
    },
    {
      title: "Account",
      items: [
        { href: "/dashboard/notifications", label: "Notifications", Icon: BellIcon, tone: "bg-brand-soft text-brand-deep", badge: unread },
        { href: "/dashboard/payments", label: "Payments", Icon: FileIcon, tone: "bg-mint/40 text-ink" },
        { href: "/dashboard/refer", label: "Refer and earn", Icon: HeartIcon, tone: "bg-blush/60 text-ink" },
        { href: "/dashboard/support", label: "Help and support", Icon: ChatIcon, tone: "bg-sky/40 text-ink" },
        { href: "/dashboard/settings", label: "Settings", Icon: SettingsIcon, tone: "bg-ink/5 text-ink" },
      ],
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <motion.section
        initial={{ opacity: 0, scale: 0.94, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 140, damping: 16 }}
        className="relative isolate h-fit overflow-hidden rounded-[36px] border-[1.5px] border-brand-deep bg-brand p-6 sm:p-8 lg:sticky lg:top-6 lg:col-span-5"
      >
        <motion.span className="absolute right-8 top-8 w-8" animate={{ rotate: 360 }} transition={{ duration: 12, repeat: Infinity, ease: "linear" }}>
          <Star className="w-8" />
        </motion.span>
        <Star className="absolute bottom-10 right-20 w-5" delay={800} />
        <motion.span
          className="inline-block rounded-full bg-white/50 p-1.5"
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          whileHover={{ scale: 1.08, rotate: 8 }}
          transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.2 }}
        >
          <Avatar seed={student.avatarSeed} size={88} ring={false} label={`${student.name}'s avatar`} />
        </motion.span>
        <AnimatedTitle as="h1" text={student.fullName} delay={0.35} className="mt-4 text-3xl font-extrabold tracking-tight" />
        <p className="font-medium text-ink/75">Final year · B.Tech CSE</p>
        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          {STATS.map((s, i) => (
            <motion.div
              key={s.l}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -6 }}
              transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.5 + i * 0.1 }}
              className="rounded-3xl bg-white/45 px-2 py-4 backdrop-blur"
            >
              <p className="text-3xl font-extrabold">
                <Counter value={s.v} />
              </p>
              <p className="text-xs font-semibold text-ink/75">{s.l}</p>
            </motion.div>
          ))}
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Link href="/dashboard/settings" className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-pill bg-ink px-6 font-bold text-white"><Liquid />
            <UserIcon width={18} height={18} /> Edit profile
          </Link>
          <button onClick={() => setOut(true)} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-pill bg-white/50 px-6 font-bold text-ink hover:bg-white/70"><Liquid clear />
            <LogoutIcon width={18} height={18} /> Log out
          </button>
        </div>
      </motion.section>

      <div className="space-y-5 lg:col-span-7">
        {GROUPS.map((g, gi) => (
          <section key={g.title} aria-labelledby={`g-${gi}`}>
            <h2 id={`g-${gi}`} className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-muted">
              {g.title}
            </h2>
            <div className="wob relative">
              <Glass most={28} />
              <motion.ul
                className="overflow-hidden rounded-[28px]"
                initial="hidden"
                animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04, delayChildren: 0.15 + gi * 0.1 } } }}
              >
                {g.items.map(({ href, label, Icon, tone, badge }) => (
                  <motion.li key={href} variants={{ hidden: { opacity: 0, x: 20 }, show: { opacity: 1, x: 0 } }} className="border-b border-line last:border-0">
                    <Link href={href} className="group flex min-h-16 items-center gap-4 px-4 transition-colors hover:bg-white">
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${tone}`}>
                        <Icon width={18} height={18} />
                      </span>
                      <span className="flex-1 font-bold">{label}</span>
                      {!!badge && <span className="grid h-6 min-w-6 place-items-center rounded-pill bg-live px-1.5 text-xs font-extrabold text-white">{badge}</span>}
                      <ChevronRight width={18} height={18} className="text-muted transition-transform group-hover:translate-x-1" />
                    </Link>
                  </motion.li>
                ))}
              </motion.ul>
            </div>
          </section>
        ))}
      </div>

      <Dialog open={out} onClose={() => setOut(false)} title="Log out?">
        <p className="text-muted">Your progress is saved. You can log back in any time.</p>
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
