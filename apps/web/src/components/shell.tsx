"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useSpring, useTransform } from "motion/react";
import type { ReactNode } from "react";
import {
  AwardIcon,
  BellIcon,
  BookIcon,
  BrandMark,
  CalendarIcon,
  ChartIcon,
  ChatIcon,
  ChecklistIcon,
  FileIcon,
  GlobeIcon,
  HomeIcon,
  LockIcon,
  MenuIcon,
  SettingsIcon,
  ShareIcon,
  ShieldIcon,
  SparkIcon,
  StarIcon,
  UploadIcon,
  UserIcon,
  UsersIcon,
  VideoIcon,
} from "./icons";
import { Avatar } from "./ui";
import { MeshBackdrop, Glass } from "./glass";
import { GlassNav } from "./glass-nav";
import { useHideOnScroll } from "./motion";
import { courses, student } from "@/lib/data";
import { SessionExpired } from "./auth/session-expired";
import { useStaff } from "./admin/kit";
import type { Perm } from "@/lib/admin";
import { ME } from "@/lib/tutor";
import { SESSION_KEY, type Session } from "@/lib/mock-auth";
import { BRAND } from "@/lib/site";
import { useStored } from "@/lib/use-now";
import { AccessDenied, MaintenanceGate } from "./system";
import { InstallPrompt } from "./install-prompt";

/* Mobile bottom bar: max 5 tabs. Desktop: a slim rail (Rail) of 5, whose face opens the hub with every other page. */
const TABS = [
  { href: "/dashboard", label: "Home", Icon: HomeIcon },
  { href: "/dashboard/courses", label: "Courses", Icon: BookIcon },
  { href: "/dashboard/schedule", label: "Schedule", Icon: CalendarIcon },
  { href: "/dashboard/doubts", label: "Doubts", Icon: ChatIcon },
  { href: "/dashboard/profile", label: "Profile", Icon: UserIcon },
] as const;
const SIDE = [
  { href: "/dashboard", label: "Home", Icon: HomeIcon },
  { href: "/dashboard/courses", label: "Courses", Icon: BookIcon },
  { href: "/dashboard/schedule", label: "Schedule", Icon: CalendarIcon },
  { href: "/dashboard/tests", label: "Tests", Icon: ChecklistIcon },
  { href: "/dashboard/doubts", label: "Doubts", Icon: ChatIcon },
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
  { href: "/tutor/batches", label: "Batches", Icon: UsersIcon },
  { href: "/tutor/courses", label: "Courses", Icon: BookIcon },
  { href: "/tutor/assignments", label: "Grading", Icon: ChecklistIcon },
  { href: "/tutor/doubts", label: "Doubts", Icon: ChatIcon },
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
  ["/tutor/tests", "/tutor/assignments"],
];

/* Admin: each item needs a permission, so a support agent sees fewer */
const A_TABS = [
  { href: "/admin", label: "Home", Icon: HomeIcon, perm: "dashboard" },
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
const A_RAIL = [
  { href: "/admin", label: "Home", Icon: HomeIcon, perm: "dashboard" },
  { href: "/admin/live", label: "Live", Icon: VideoIcon, perm: "live" },
  { href: "/admin/users", label: "Users", Icon: UsersIcon, perm: "users" },
  { href: "/admin/payments", label: "Payments", Icon: FileIcon, perm: "payments" },
  { href: "/admin/support", label: "Support", Icon: ChatIcon, perm: "support" },
] as const;
/* every screen, for the menu page */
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
  ["/dashboard/recordings", "/dashboard/courses"],
  ["/dashboard/materials", "/dashboard/courses"],
  ["/dashboard/assignments", "/dashboard/courses"],
  ["/dashboard/live", "/dashboard/schedule"],
  ["/dashboard/interview", "/dashboard/doubts"],
  ["/dashboard/resume", "/dashboard/doubts"],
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
    side: A_RAIL,
    tabAlias: A_TAB_ALIAS,
    sideAlias: [["/admin/refunds", "/admin/payments"]],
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
    /* clipped at the edges of the screen, not of the 1440px: a course's red shape runs out to them */
    <div className="overflow-x-clip">
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[1440px]">
      <MeshBackdrop />
      <Rail nav={nav} role={role} />
      <main className="min-w-0 flex-1 px-4 pb-32 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">
        <div className="mx-auto w-full max-w-[1200px]">{children}</div>
      </main>
      <BottomNav nav={nav} />
      <SessionExpired />
      {role === "student" && <InstallPrompt />}
    </div>
    </div>
  );
  return role === "admin" ? shell : <MaintenanceGate>{shell}</MaintenanceGate>;
}

/* The desktop menu: five icons, and a face that opens the page with everything else (a student's in a ring of their progress). */
const started = courses.filter((c) => c.status !== "upcoming");
const DONE = started.reduce((n, c) => n + c.lessonsDone, 0) / started.reduce((n, c) => n + c.lessonsTotal, 0);

function Rail({ nav, role }: { nav: Nav; role: Role }) {
  const staff = useStaff();
  const more = {
    student: { href: "/dashboard/profile", seed: student.avatarSeed, label: `Profile and more, ${Math.round(DONE * 100)}% of your lessons done` },
    tutor: { href: "/tutor/menu", seed: ME.avatarSeed, label: "Profile and more" },
    admin: { href: "/admin/menu", seed: staff.seed, label: "All pages" },
  }[role];
  const active = useActiveIndex(nav.side, nav.sideAlias, nav.home);
  return (
    <motion.aside
      initial={{ x: -120 }}
      animate={{ x: 0 }}
      transition={{ type: "spring", stiffness: 130, damping: 20 }}
      className="wob sticky top-3 z-10 my-3 ml-3 hidden h-[calc(100dvh-1.5rem)] w-[100px] shrink-0 lg:block"
    >
      <Glass tone="liquid" most={34} />
      <div className="no-scrollbar flex h-full flex-col items-center justify-between gap-4 overflow-y-auto py-5">
        <Link href={nav.home} aria-label={`${BRAND} home`} className="rounded-2xl">
          <motion.span className="block h-11 w-11" whileHover={{ rotate: [0, -12, 12, 0], scale: 1.08 }} transition={{ duration: 0.5 }}>
            <BrandMark className="h-full w-full" />
          </motion.span>
        </Link>
        <nav aria-label="Main" className="flex flex-col gap-2">
          {nav.side.map(({ href, label, Icon }, i) => {
            const on = i === active;
            return (
              <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`group flex w-20 flex-col items-center gap-1 rounded-2xl py-1 text-xs font-semibold transition-colors ${on ? "text-ink" : "text-muted hover:text-ink"}`}>
                <span className={`relative grid h-11 w-14 place-items-center transition-colors duration-300 ${on ? "text-white" : ""}`}>
                  {on && <motion.span layoutId="rail" transition={navSpring} className="absolute inset-0 rounded-[18px] bg-press" />}
                  <Icon width={22} height={22} className="relative transition-transform duration-500 ease-spring group-hover:-translate-y-0.5 group-hover:scale-110" />
                </span>
                {label}
              </Link>
            );
          })}
        </nav>
        <Link href={more.href} aria-label={more.label} aria-current={active < 0 ? "page" : undefined} className="group flex w-20 flex-col items-center gap-1 rounded-2xl py-1 text-xs font-semibold text-muted transition-colors hover:text-ink aria-[current]:text-ink">
          <span className="relative grid h-14 w-14 place-items-center">
            <svg aria-hidden viewBox="0 0 56 56" className="absolute inset-0 -rotate-90 fill-none" strokeWidth="3.5">
              <circle cx="28" cy="28" r="26" className="stroke-line" />
              {role === "student" && <motion.circle cx="28" cy="28" r="26" strokeLinecap="round" className="stroke-brand" initial={{ pathLength: 0 }} animate={{ pathLength: DONE }} transition={{ type: "spring", stiffness: 40, damping: 14, delay: 0.5 }} />}
            </svg>
            <span className="transition-transform duration-500 ease-spring group-hover:scale-110">
              <Avatar seed={more.seed} size={42} ring={false} />
            </span>
          </span>
          More
        </Link>
      </div>
    </motion.aside>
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
        className="flex justify-center"
      >
        <GlassNav tabs={nav.tabs} active={active} />
      </motion.div>
    </motion.nav>
  );
}
