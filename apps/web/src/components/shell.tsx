"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useSpring, useTransform } from "motion/react";
import { Fragment, useRef, useState, type ReactNode } from "react";
import {
  AwardIcon,
  BellIcon,
  BookIcon,
  BoltIcon,
  CalendarIcon,
  ChartIcon,
  ChatIcon,
  ChecklistIcon,
  FileIcon,
  GlobeIcon,
  HomeIcon,
  LockIcon,
  LogoutIcon,
  MenuIcon,
  SettingsIcon,
  ShareIcon,
  ShieldIcon,
  SparkIcon,
  StarIcon,
  TargetIcon,
  UploadIcon,
  UserIcon,
  UsersIcon,
  VideoIcon,
} from "./icons";
import { Avatar } from "./ui";
import { Backdrop, Rocket } from "./illustrations";
import { useHideOnScroll } from "./motion";
import { gsap, useAnim } from "@/lib/gsap";
import { student } from "@/lib/data";
import { SessionExpired } from "./auth/session-expired";
import { AppSearch, NotificationBell } from "./student/header-tools";
import { useStaff } from "./admin/kit";
import { refunds, applications, type Perm } from "@/lib/admin";
import { SESSION_KEY, type Session } from "@/lib/mock-auth";
import { BRAND } from "@/lib/site";
import { useStored } from "@/lib/use-now";
import { AccessDenied, MaintenanceGate } from "./system";
import { InstallPrompt } from "./install-prompt";

/* Mobile bottom bar: max 5 tabs. Desktop sidebar: the full student menu. */
const TABS = [
  { href: "/dashboard", label: "Home", Icon: HomeIcon },
  { href: "/dashboard/courses", label: "Courses", Icon: BookIcon },
  { href: "/dashboard/schedule", label: "Schedule", Icon: CalendarIcon },
  { href: "/dashboard/doubts", label: "Doubts", Icon: ChatIcon },
  { href: "/dashboard/profile", label: "Profile", Icon: UserIcon },
] as const;
const SIDE = [
  { href: "/dashboard", label: "Home", Icon: HomeIcon },
  { href: "/dashboard/courses", label: "My courses", Icon: BookIcon },
  { href: "/dashboard/schedule", label: "Schedule", Icon: CalendarIcon },
  { href: "/dashboard/recordings", label: "Recordings", Icon: VideoIcon },
  { href: "/dashboard/tests", label: "Tests", Icon: ChecklistIcon },
  { href: "/dashboard/progress", label: "Progress", Icon: ChartIcon },
  { href: "/dashboard/doubts", label: "Doubts", Icon: ChatIcon },
  { href: "/dashboard/certificates", label: "Certificates", Icon: AwardIcon },
  { href: "/dashboard/payments", label: "Payments", Icon: FileIcon },
  { href: "/dashboard/settings", label: "Settings", Icon: SettingsIcon },
] as const;

/* Tutor app: same shell, its own menu */
const T_TABS = [
  { href: "/tutor", label: "Today", Icon: HomeIcon },
  { href: "/tutor/batches", label: "Batches", Icon: UsersIcon },
  { href: "/tutor/assignments", label: "Grading", Icon: ChecklistIcon },
  { href: "/tutor/doubts", label: "Doubts", Icon: ChatIcon },
  { href: "/tutor/menu", label: "Menu", Icon: MenuIcon },
] as const;
const T_SIDE = [
  { href: "/tutor", label: "Today", Icon: HomeIcon },
  { href: "/tutor/courses", label: "My courses", Icon: BookIcon },
  { href: "/tutor/batches", label: "Batches", Icon: UsersIcon },
  { href: "/tutor/assignments", label: "Assignments", Icon: ChecklistIcon },
  { href: "/tutor/tests", label: "Tests", Icon: TargetIcon },
  { href: "/tutor/doubts", label: "Doubts", Icon: ChatIcon },
  { href: "/tutor/earnings", label: "Earnings", Icon: ChartIcon },
  { href: "/tutor/settings", label: "Settings", Icon: SettingsIcon },
] as const;
const T_TAB_ALIAS: [string, string][] = [
  ["/tutor/sessions", "/tutor/batches"],
  ["/tutor/live", "/tutor/batches"],
  ["/tutor/tests", "/tutor/assignments"],
  ["/tutor/", "/tutor/menu"],
];
const T_SIDE_ALIAS: [string, string][] = [
  ["/tutor/sessions", "/tutor/batches"],
  ["/tutor/live", "/tutor/batches"],
  ["/tutor/menu", "/tutor/settings"],
];

/* Admin: grouped sidebar; each item needs a permission, so a support agent sees fewer */
const A_TABS = [
  { href: "/admin", label: "Dashboard", Icon: HomeIcon, perm: "dashboard" },
  { href: "/admin/live", label: "Live", Icon: VideoIcon, perm: "live" },
  { href: "/admin/users", label: "Users", Icon: UsersIcon, perm: "users" },
  {
    href: "/admin/payments",
    label: "Payments",
    Icon: FileIcon,
    perm: "payments",
  },
  { href: "/admin/menu", label: "Menu", Icon: MenuIcon },
] as const;
export const A_SIDE: readonly Item[] = [
  {
    href: "/admin",
    label: "Dashboard",
    Icon: HomeIcon,
    perm: "dashboard",
    group: "Overview",
  },
  {
    href: "/admin/live",
    label: "Live monitor",
    Icon: VideoIcon,
    perm: "live",
    group: "Overview",
  },
  {
    href: "/admin/analytics",
    label: "Analytics",
    Icon: ChartIcon,
    perm: "analytics",
    group: "Overview",
  },
  {
    href: "/admin/users",
    label: "Users",
    Icon: UsersIcon,
    perm: "users",
    group: "People",
  },
  {
    href: "/admin/tutor-applications",
    label: "Applications",
    Icon: ChecklistIcon,
    perm: "applications",
    group: "People",
  },
  {
    href: "/admin/tutors",
    label: "Tutors",
    Icon: AwardIcon,
    perm: "tutors",
    group: "People",
  },
  {
    href: "/admin/team",
    label: "Team and roles",
    Icon: ShieldIcon,
    perm: "team",
    group: "People",
  },
  {
    href: "/admin/courses",
    label: "Courses",
    Icon: BookIcon,
    perm: "courses",
    group: "Catalog",
  },
  {
    href: "/admin/batches",
    label: "Batches",
    Icon: CalendarIcon,
    perm: "batches",
    group: "Catalog",
  },
  {
    href: "/admin/reviews",
    label: "Reviews",
    Icon: StarIcon,
    perm: "reviews",
    group: "Catalog",
  },
  {
    href: "/admin/payments",
    label: "Payments",
    Icon: FileIcon,
    perm: "payments",
    group: "Money",
  },
  {
    href: "/admin/refunds",
    label: "Refunds",
    Icon: ShareIcon,
    perm: "refunds",
    group: "Money",
  },
  {
    href: "/admin/coupons",
    label: "Coupons",
    Icon: SparkIcon,
    perm: "coupons",
    group: "Money",
  },
  {
    href: "/admin/payouts",
    label: "Payouts",
    Icon: UploadIcon,
    perm: "payouts",
    group: "Money",
  },
  {
    href: "/admin/content",
    label: "Content",
    Icon: GlobeIcon,
    perm: "content",
    group: "Engage",
  },
  {
    href: "/admin/broadcasts",
    label: "Broadcasts",
    Icon: BellIcon,
    perm: "broadcasts",
    group: "Engage",
  },
  {
    href: "/admin/support",
    label: "Support",
    Icon: ChatIcon,
    perm: "support",
    group: "Engage",
  },
  {
    href: "/admin/settings",
    label: "Settings",
    Icon: SettingsIcon,
    perm: "settings",
    group: "System",
  },
  {
    href: "/admin/audit",
    label: "Audit log",
    Icon: LockIcon,
    perm: "audit",
    group: "System",
  },
];
const A_TAB_ALIAS: [string, string][] = [
  ["/admin/refunds", "/admin/payments"],
  ["/admin/", "/admin/menu"],
];

type Nav = {
  home: string;
  tabs: readonly Item[];
  side: readonly Item[];
  tabAlias: [string, string][];
  sideAlias: [string, string][];
};
type Item = {
  href: string;
  label: string;
  Icon: typeof HomeIcon;
  perm?: Perm;
  group?: string;
};

/* Pages that are not in a menu light up their closest parent */
const TAB_ALIAS: [string, string][] = [
  ["/dashboard/recordings", "/dashboard/courses"],
  ["/dashboard/materials", "/dashboard/courses"],
  ["/dashboard/assignments", "/dashboard/courses"],
  ["/dashboard/tests", "/dashboard/courses"],
  ["/dashboard/live", "/dashboard/schedule"],
  ["/dashboard/interview", "/dashboard/doubts"],
  ["/dashboard/resume", "/dashboard/doubts"],
  ["/dashboard/", "/dashboard/profile"],
];
const SIDE_ALIAS: [string, string][] = [
  ["/dashboard/materials", "/dashboard/courses"],
  ["/dashboard/assignments", "/dashboard/courses"],
  ["/dashboard/live", "/dashboard/schedule"],
  ["/dashboard/interview", "/dashboard/doubts"],
  ["/dashboard/resume", "/dashboard/doubts"],
  ["/dashboard/", "/dashboard/settings"],
];

type Role = "student" | "tutor" | "admin";
const NAV: Record<Role, Nav> = {
  student: {
    home: "/dashboard",
    tabs: TABS,
    side: SIDE,
    tabAlias: TAB_ALIAS,
    sideAlias: SIDE_ALIAS,
  },
  tutor: {
    home: "/tutor",
    tabs: T_TABS,
    side: T_SIDE,
    tabAlias: T_TAB_ALIAS,
    sideAlias: T_SIDE_ALIAS,
  },
  admin: {
    home: "/admin",
    tabs: A_TABS,
    side: A_SIDE,
    tabAlias: A_TAB_ALIAS,
    sideAlias: [["/admin/menu", "/admin"]],
  },
};

const navSpring = { type: "spring", stiffness: 460, damping: 32 } as const;

function useActiveIndex(
  list: readonly { href: string }[],
  alias: [string, string][],
  home: string,
) {
  const path = usePathname();
  const match = (p: string) =>
    list.findIndex((n) =>
      n.href === home ? p === home : p.startsWith(n.href),
    );
  let i = match(path);
  if (i < 0) {
    const a = alias.find(([from]) => path.startsWith(from));
    if (a) i = match(a[1]);
  }
  return i;
}

export function AppShell({
  children,
  role = "student",
}: {
  children: ReactNode;
  role?: Role;
}) {
  const { can } = useStaff();
  const base = NAV[role];
  const allowed = (i: Item) => role !== "admin" || !i.perm || can(i.perm);
  const nav = {
    ...base,
    tabs: base.tabs.filter(allowed),
    side: base.side.filter(allowed),
  };
  // SH-03: signed in, but into another area (the API answers 403 for real)
  const [session, , ready] = useStored<Session>(SESSION_KEY, null);
  if (ready && session && session.role !== role)
    return <AccessDenied area={role} signedInAs={session} />;
  const shell = (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[1440px]">
      <Backdrop />
      <Sidebar nav={nav} role={role} />
      <main className="min-w-0 flex-1 px-4 pb-32 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">
        <div className="mx-auto w-full max-w-[1200px]">{children}</div>
      </main>
      <BottomNav nav={nav} />
      <SessionExpired />
      {role === "student" && <InstallPrompt />}
    </div>
  );
  return role === "admin" ? shell : <MaintenanceGate>{shell}</MaintenanceGate>;
}

function Logo({ href }: { href: string }) {
  return (
    <Link href={href} className="group flex items-center gap-2.5 rounded-2xl">
      <motion.span
        className="grid h-11 w-11 place-items-center rounded-2xl bg-brand text-ink shadow-soft"
        whileHover={{ rotate: [0, -12, 12, 0], scale: 1.08 }}
        transition={{ duration: 0.5 }}
      >
        <BoltIcon width={22} height={22} />
      </motion.span>
      <span className="text-xl font-extrabold tracking-tight">
        {BRAND}
      </span>
    </Link>
  );
}

function Sidebar({ nav, role }: { nav: Nav; role: Role }) {
  const active = useActiveIndex(nav.side, nav.sideAlias, nav.home);
  const [hovered, setHovered] = useState<number | null>(null);
  const ref = useRef<HTMLElement>(null);

  // GSAP: sidebar items cascade in on first load
  useAnim(ref, (el) => {
    gsap.set(el, { autoAlpha: 1 });
    gsap.from(el.querySelectorAll("[data-side]"), {
      x: -40,
      autoAlpha: 0,
      stagger: 0.07,
      duration: 0.9,
      ease: "expo.out",
      delay: 0.1,
    });
  });

  return (
    <aside
      ref={ref}
      data-anim
      className="no-scrollbar sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col gap-6 overflow-y-auto p-6 lg:flex"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-6 right-0 w-px bg-gradient-to-b from-transparent via-line to-transparent"
      />
      <div data-side>
        <Logo href={nav.home} />
      </div>
      <nav
        aria-label="Main"
        className="flex flex-col gap-1"
        onMouseLeave={() => setHovered(null)}
      >
        {nav.side.map(({ href, label, Icon, group }, i) => {
          const on = i === active;
          return (
            <Fragment key={href}>
              {group && group !== nav.side[i - 1]?.group && (
                <p
                  data-side
                  className="mt-3 px-5 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted first:mt-0"
                >
                  {group}
                </p>
              )}
              <Link
                data-side
                href={href}
                aria-current={on ? "page" : undefined}
                onMouseEnter={() => setHovered(i)}
                className={`relative flex h-11 shrink-0 items-center gap-3.5 rounded-pill px-5 text-[15px] font-semibold transition-colors duration-300 ${
                  on ? "text-white" : "text-ink/70 hover:text-ink"
                }`}
              >
                {hovered === i && !on && (
                  <motion.span
                    layoutId="side-hover"
                    className="absolute inset-0 rounded-pill bg-white/70 shadow-soft"
                    transition={navSpring}
                  />
                )}
                {on && (
                  <motion.span
                    layoutId="side-active"
                    className="absolute inset-0 rounded-pill bg-ink shadow-lift"
                    transition={navSpring}
                  />
                )}
                <motion.span
                  className={`relative ${on ? "text-brand" : ""}`}
                  animate={
                    hovered === i
                      ? { rotate: [0, -14, 10, 0], scale: 1.12 }
                      : { rotate: 0, scale: 1 }
                  }
                  transition={{ duration: 0.45 }}
                >
                  <Icon width={20} height={20} />
                </motion.span>
                <span className="relative">{label}</span>
              </Link>
            </Fragment>
          );
        })}
      </nav>

      {role === "student" ? (
        <AiCard />
      ) : role === "tutor" ? (
        <TutorCard />
      ) : (
        <AdminCard />
      )}
      <Link
        href="/login"
        prefetch={false}
        data-side
        className="flex min-h-11 shrink-0 items-center gap-3 rounded-pill px-5 font-semibold text-muted transition-colors hover:text-danger"
      >
        <LogoutIcon /> Log out
      </Link>
    </aside>
  );
}

function AiCard() {
  return (
    <motion.div
      data-side
      className="glow-border group relative mt-auto shrink-0 overflow-hidden rounded-card border-[1.5px] border-violet-deep bg-violet p-5 text-white shadow-[0_20px_40px_-18px_rgb(92_96_196/0.7)]"
      whileHover={{ y: -4 }}
    >
      <motion.span
        className="absolute -right-4 -top-3 w-24"
        animate={{ y: [0, -8, 0], rotate: [0, 4, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <Rocket className="w-full transition-transform duration-700 ease-(--ease-spring) group-hover:-translate-y-4 group-hover:translate-x-4" />
      </motion.span>
      <p className="relative w-2/3 text-lg font-extrabold leading-tight">
        Ask the AI doubt solver
      </p>
      <p className="relative mt-1 text-sm text-white/85">
        12 of 20 questions left today
      </p>
      <motion.span
        className="relative mt-4 inline-block"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
      >
        <Link
          href="/dashboard/doubts"
          className="shine inline-flex min-h-11 items-center rounded-pill bg-white px-5 text-sm font-bold text-ink"
        >
          Ask a doubt
        </Link>
      </motion.span>
    </motion.div>
  );
}

function TutorCard() {
  return (
    <motion.div
      data-side
      className="relative mt-auto shrink-0 overflow-hidden rounded-card bg-ink p-5 text-white shadow-lift"
      whileHover={{ y: -4 }}
    >
      <span
        aria-hidden
        className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand/30 blur-2xl"
      />
      <p className="relative text-lg font-extrabold leading-tight">
        Start a new batch
      </p>
      <p className="relative mt-1 text-sm text-white/70">
        Jan alternate-day batch needs 8 more students
      </p>
      <motion.span
        className="relative mt-4 inline-block"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
      >
        <Link
          href="/tutor/batches/new"
          className="shine inline-flex min-h-11 items-center rounded-pill bg-brand px-5 text-sm font-bold text-ink"
        >
          Create batch
        </Link>
      </motion.span>
    </motion.div>
  );
}

function AdminCard() {
  const waiting = refunds.filter((r) => r.status === "waiting").length;
  const apps = applications.filter((a) => a.status === "new").length;
  return (
    <motion.div
      data-side
      className="relative mt-auto shrink-0 overflow-hidden rounded-card bg-ink p-5 text-white shadow-lift"
      whileHover={{ y: -4 }}
    >
      <span
        aria-hidden
        className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-violet/40 blur-2xl"
      />
      <p className="relative text-lg font-extrabold leading-tight">
        Needs you today
      </p>
      <p className="relative mt-1 text-sm text-white/70">
        {waiting} refunds waiting · {apps} new tutor applications
      </p>
      <motion.span
        className="relative mt-4 inline-block"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
      >
        <Link
          href="/admin/refunds"
          className="shine inline-flex min-h-11 items-center rounded-pill bg-brand px-5 text-sm font-bold text-ink"
        >
          Review refunds
        </Link>
      </motion.span>
    </motion.div>
  );
}

function BottomNav({ nav }: { nav: Nav }) {
  const active = useActiveIndex(nav.tabs, nav.tabAlias, nav.home);
  const hidden = useHideOnScroll();
  const y = useSpring(useTransform(hidden, [0, 1], [0, 140]), {
    stiffness: 300,
    damping: 30,
  });

  return (
    <motion.nav
      aria-label="Main"
      style={{ y }}
      className="pb-safe fixed inset-x-0 bottom-0 z-40 px-4 lg:hidden"
    >
      <motion.div
        initial={{ y: 120 }}
        animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 160, damping: 20, delay: 0.3 }}
        className="relative mx-auto flex h-[76px] max-w-[460px] items-center rounded-pill bg-ink/95 p-2 shadow-[0_18px_40px_-10px_rgba(43,45,51,0.5)] backdrop-blur-xl"
      >
        {nav.tabs.map(({ href, label, Icon }, i) => {
          const on = i === active;
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={on ? "page" : undefined}
              className="relative z-10 grid h-full flex-1 place-items-center rounded-full"
            >
              {on && (
                <motion.span
                  layoutId="nav-circle"
                  className="absolute h-[60px] w-[60px] rounded-full bg-black shadow-[0_0_0_1px_rgb(255_255_255/0.06),0_0_24px_rgb(142_146_232/0.5)]"
                  transition={{ type: "spring", stiffness: 380, damping: 26 }}
                />
              )}
              <motion.span
                className={`relative ${on ? "text-violet" : "text-white/55"}`}
                animate={on ? { y: -3, scale: 1.15 } : { y: 0, scale: 1 }}
                whileTap={{ scale: 0.75 }}
                transition={{ type: "spring", stiffness: 500, damping: 18 }}
              >
                <Icon width={24} height={24} />
              </motion.span>
              {on && (
                <motion.span
                  layoutId="nav-dot"
                  aria-hidden
                  className="absolute bottom-[15px] h-1 w-1 rounded-full bg-brand"
                  transition={{ type: "spring", stiffness: 380, damping: 26 }}
                />
              )}
            </Link>
          );
        })}
      </motion.div>
    </motion.nav>
  );
}

/* Greeting header used on Home and Progress */
const RING_R = 33;
const RING_LEN = 2 * Math.PI * RING_R;

export function Greeting() {
  const ref = useRef<HTMLElement>(null);
  useAnim(ref, (el) => {
    gsap.set(el, { autoAlpha: 1 });
    gsap
      .timeline({ defaults: { ease: "expo.out" } })
      .from(el.querySelector("[data-g='avatar']"), {
        scale: 0,
        rotate: -90,
        duration: 1.1,
        ease: "back.out(1.8)",
      })
      .from(
        el.querySelectorAll("[data-g='text']"),
        { x: -24, autoAlpha: 0, stagger: 0.1, duration: 0.9 },
        "-=0.8",
      )
      .from(
        el.querySelector("[data-g='bell']"),
        { scale: 0, rotate: 45, duration: 0.8, ease: "back.out(2)" },
        "-=0.7",
      );
  });

  return (
    <header
      ref={ref}
      data-anim
      className="flex items-center justify-between gap-3"
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <Link
          href="/dashboard/profile"
          aria-label="Open profile"
          className="shrink-0 rounded-full"
        >
          <motion.span
            data-g="avatar"
            className="relative grid h-[72px] w-[72px] shrink-0 place-items-center"
            whileHover={{ scale: 1.08, rotate: -6 }}
          >
            {/* progress ring fills to the student's progress */}
            <svg
              aria-hidden
              viewBox="0 0 72 72"
              className="absolute inset-0 -rotate-90"
            >
              <circle
                cx="36"
                cy="36"
                r={RING_R}
                fill="none"
                stroke="var(--color-violet-soft)"
                strokeWidth="5"
              />
              <circle
                cx="36"
                cy="36"
                r={RING_R}
                fill="none"
                stroke="url(#ring-grad)"
                strokeWidth="5"
                strokeLinecap="round"
                className="ring-progress"
                style={{
                  ["--len" as string]: RING_LEN,
                  ["--to" as string]: RING_LEN * (1 - student.progress / 100),
                }}
              />
              <defs>
                <linearGradient id="ring-grad" x1="0" x2="1" y1="0" y2="1">
                  <stop offset="0" stopColor="var(--color-violet)" />
                  <stop offset="1" stopColor="var(--color-brand)" />
                </linearGradient>
              </defs>
            </svg>
            <Avatar
              seed={student.avatarSeed}
              size={54}
              ring={false}
              label={`${student.name}'s avatar`}
            />
          </motion.span>
        </Link>
        <div className="min-w-0">
          <h1
            data-g="text"
            className="truncate text-2xl font-extrabold tracking-tight sm:text-[1.75rem]"
          >
            Hello, <span className="text-gradient">{student.name}</span>{" "}
            <span className="animate-wave" aria-hidden>
              👋
            </span>
          </h1>
          <p
            data-g="text"
            className="flex items-center gap-1.5 text-[15px] text-ink/80"
          >
            <BoltIcon
              width={16}
              height={16}
              className="animate-twinkle text-violet"
            />
            Progress: <span className="font-bold">{student.progress}%</span>
          </p>
        </div>
      </div>
      <div
        data-g="bell"
        className="flex shrink-0 items-center gap-1.5 sm:gap-2"
      >
        <AppSearch />
        <NotificationBell />
      </div>
    </header>
  );
}
