"use client";

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "motion/react";
import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  AwardIcon,
  BrandMark,
  BookIcon,
  ChatIcon,
  CloseIcon,
  MenuIcon,
  SearchIcon,
  UserIcon,
  UsersIcon,
  WhatsAppIcon,
} from "../icons";
import { Art } from "../art";
import { Backdrop, Glass } from "../glass";
import { GlassNav } from "../glass-nav";
import { MaintenanceGate } from "../system";
import { Button, ButtonLink, Dialog } from "../kit";
import { activeCourses, TUTORS } from "@/lib/catalog";
import { BRAND, CONTACT, FOOTER_LINKS, PUBLIC_NAV } from "@/lib/site";

export function Logo({ dark }: { dark?: boolean }) {
  return (
    <Link
      href="/"
      className="group flex items-center gap-2 rounded-2xl"
      aria-label={`${BRAND} home`}
    >
      <motion.span
        className="block h-10 w-10"
        whileHover={{ rotate: [0, -14, 10, 0], scale: 1.06 }}
        transition={{ duration: 0.5 }}
      >
        <BrandMark className="h-full w-full" />
      </motion.span>
      <span
        className={`text-[1.6rem] font-bold leading-none tracking-tight ${dark ? "text-white" : ""}`}
      >
        {BRAND}
      </span>
    </Link>
  );
}

/* ───────── Public shell ───────── */
export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <MaintenanceGate>
      <div className="relative min-h-dvh overflow-x-clip">
        <Backdrop />
        <SiteHeader />
        <main id="main" className="pt-24 sm:pt-28">
          {children}
        </main>
        <SiteFooter />
        <WhatsAppButton />
        <CookieBanner />
      </div>
    </MaintenanceGate>
  );
}

const NAV_ICONS = {
  "/courses": BookIcon,
  "/tutors": UsersIcon,
  "/teach": AwardIcon,
  "/help": ChatIcon,
};
const PUBLIC_TABS = PUBLIC_NAV.map((n) => ({ ...n, Icon: NAV_ICONS[n.href] }));

function SiteHeader() {
  const path = usePathname();
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    if (Math.abs(y - prev) > 6) setHidden(y > prev && y > 220);
  });

  return (
    <>
      <a
        href="#main"
        className="sr-only z-[100] rounded-pill bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <motion.header
        animate={{ y: hidden && !menu ? -110 : 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 32 }}
        className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4"
      >
        <motion.div
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{
            type: "spring",
            stiffness: 160,
            damping: 20,
            delay: 0.1,
          }}
          className="wob relative mx-auto flex h-16 max-w-6xl items-center gap-3 lg:h-[78px] pl-5 pr-2 sm:pl-6"
        >
          <Glass tone="liquid" />
          <Logo />
          <nav aria-label="Main" className="ml-4 hidden lg:block">
            <GlassNav
              tabs={PUBLIC_TABS}
              active={PUBLIC_NAV.findIndex((n) => path.startsWith(n.href))}
              className="w-[480px]!"
            />
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              onClick={() => setSearch(true)}
              aria-label="Search courses and tutors"
              className="grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-ink/5"
            >
              <SearchIcon width={20} height={20} />
            </button>
            <Link
              href="/login"
              className="hidden rounded-pill px-4 py-2.5 text-[17px] font-semibold transition-colors hover:bg-brand/20 sm:block"
            >
              Log in
            </Link>
            <span className="hidden sm:inline-flex">
              <ButtonLink href="/signup" className="!min-h-11 !px-5">
                Sign up free
              </ButtonLink>
            </span>
            <button
              onClick={() => setMenu((m) => !m)}
              aria-expanded={menu}
              aria-controls="mobile-menu"
              aria-label={menu ? "Close menu" : "Open menu"}
              className="relative grid h-11 w-11 place-items-center rounded-full bg-ink text-white lg:hidden"
            ><Liquid />
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={menu ? "x" : "m"}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {menu ? (
                    <CloseIcon width={20} height={20} />
                  ) : (
                    <MenuIcon width={20} height={20} />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </motion.div>
      </motion.header>

      <MobileMenu open={menu} onClose={() => setMenu(false)} />
      <SearchDialog open={search} onClose={() => setSearch(false)} />
    </>
  );
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-menu"
          initial={{ clipPath: "circle(0% at calc(100% - 44px) 44px)" }}
          animate={{ clipPath: "circle(150% at calc(100% - 44px) 44px)" }}
          exit={{ clipPath: "circle(0% at calc(100% - 44px) 44px)" }}
          transition={{ type: "spring", stiffness: 80, damping: 18 }}
          className="fixed inset-0 z-40 flex flex-col bg-[linear-gradient(180deg,white,var(--color-app)_55%,var(--color-blush))] px-6 pb-10 pt-28 lg:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col">
            {[
              ...PUBLIC_NAV,
              { href: "/demo", label: "Free demo class" },
              { href: "/about", label: "About" },
            ].map((n, i) => (
              <motion.span
                key={n.href}
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  delay: 0.12 + i * 0.05,
                  type: "spring",
                  stiffness: 200,
                  damping: 20,
                }}
              >
                <Link
                  href={n.href}
                  onClick={onClose}
                  className="flex min-h-14 items-center justify-between border-b border-ink/10 font-head text-[1.6rem] font-extrabold tracking-[-0.055em]"
                >
                  {n.label}
                  <span aria-hidden className="text-xl">
                    →
                  </span>
                </Link>
              </motion.span>
            ))}
          </nav>
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-auto grid grid-cols-2 gap-3"
          >
            <ButtonLink href="/login" variant="light" className="w-full">
              Log in
            </ButtonLink>
            <ButtonLink href="/signup" variant="dark" className="w-full">
              Sign up free
            </ButtonLink>
          </motion.div>
          <p className="mt-6 text-center font-hand text-2xl text-ink/70">
            see you in class ✦
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* Global search: courses, tutors and help pages */
const PAGES = [
  { href: "/help", label: "Help & FAQ" },
  { href: "/refund-policy", label: "Refund policy" },
  { href: "/demo", label: "Free demo class" },
  { href: "/verify", label: "Verify a certificate" },
];

function SearchDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s)
      return { courses: activeCourses.slice(0, 4), tutors: [], pages: [] };
    return {
      courses: activeCourses
        .filter((c) =>
          `${c.title} ${c.category} ${c.short}`.toLowerCase().includes(s),
        )
        .slice(0, 5),
      tutors: TUTORS.filter((t) =>
        `${t.name} ${t.skills.join(" ")}`.toLowerCase().includes(s),
      ).slice(0, 3),
      pages: PAGES.filter((p) => p.label.toLowerCase().includes(s)),
    };
  }, [q]);
  const none =
    q &&
    !results.courses.length &&
    !results.tutors.length &&
    !results.pages.length;

  return (
    <Dialog open={open} onClose={onClose} title="Search" wide>
      <label className="relative block">
        <span className="sr-only">Search courses, tutors and help</span>
        <SearchIcon
          width={20}
          height={20}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Try 'dynamic programming' or 'aptitude'"
          className="h-14 w-full rounded-2xl border-[1.5px] border-line bg-white pl-12 pr-4 text-base font-medium outline-none focus:border-brand focus:shadow-[0_0_0_4px_var(--color-brand-soft)]"
        />
      </label>
      <div className="mt-5 space-y-5">
        {none && (
          <p className="py-6 text-center text-muted">
            Nothing matches “{q}”. Try a topic like DSA or SQL.
          </p>
        )}
        {!!results.courses.length && (
          <section>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
              {q ? "Courses" : "Popular courses"}
            </p>
            <ul className="space-y-1">
              {results.courses.map((c, i) => (
                <motion.li
                  key={c.slug}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Link
                    href={`/courses/${c.slug}`}
                    onClick={onClose}
                    className="flex items-center gap-3 rounded-2xl p-2.5 transition-colors hover:bg-white"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-deep">
                      <BookIcon width={18} height={18} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-bold">
                        {c.title}
                      </span>
                      <span className="block text-xs text-muted">
                        {c.category} · {c.level}
                      </span>
                    </span>
                  </Link>
                </motion.li>
              ))}
            </ul>
          </section>
        )}
        {!!results.tutors.length && (
          <section>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
              Tutors
            </p>
            <ul className="space-y-1">
              {results.tutors.map((t) => (
                <li key={t.slug}>
                  <Link
                    href={`/tutors/${t.slug}`}
                    onClick={onClose}
                    className="flex items-center gap-3 rounded-2xl p-2.5 transition-colors hover:bg-white"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-soft text-violet-deep">
                      <UserIcon width={18} height={18} />
                    </span>
                    <span className="font-bold">{t.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {!!results.pages.length && (
          <ul className="flex flex-wrap gap-2">
            {results.pages.map((p) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  onClick={onClose}
                  className="inline-flex min-h-10 items-center rounded-pill bg-white px-4 text-sm font-semibold hover:bg-brand-soft"
                >
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link
          href={`/courses${q ? `?q=${encodeURIComponent(q)}` : ""}`}
          onClick={onClose}
          className="block text-center text-sm font-bold text-brand-deep hover:underline"
        >
          See all results in courses →
        </Link>
      </div>
    </Dialog>
  );
}

/* ───────── Footer ───────── */
const FOOTER_PILL_NAV = [
  { href: "/", label: "Home" },
  ...PUBLIC_NAV,
  { href: "/about", label: "About" },
];

function SiteFooter() {
  const [sent, setSent] = useState(false);
  return (
    <footer className="relative mt-20 overflow-hidden">
      <div className="relative mx-auto max-w-6xl px-5 pb-24 sm:px-10 sm:pb-10">
        <div className="text-center">
          <p
            aria-label={BRAND}
            className="select-none bg-[linear-gradient(180deg,var(--color-brand),var(--color-violet))] bg-clip-text font-head text-[clamp(3.4rem,15.5vw,12rem)] font-extrabold leading-none tracking-[-0.075em] text-transparent"
          >
            {BRAND}
          </p>
          <nav
            aria-label="Footer primary"
            className="wob relative mx-auto mt-6 inline-flex max-w-full flex-wrap items-center justify-center gap-x-1 p-2"
          >
            <Glass tone="liquid" most={32} />
            {FOOTER_PILL_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-pill px-4 text-base font-semibold transition-colors hover:bg-brand/20"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

          {/* tagline, weekly tips, all links */}
          <div className="mt-12 grid gap-8 border-t border-ink/10 pt-8 lg:grid-cols-[1.2fr_1.8fr] lg:items-start">
            <div>
              <p className="max-w-md text-sm leading-relaxed text-ink/85">
                Live placement prep with tutors who have sat on the other side
                of the table. Small batches, fixed days, real feedback.
              </p>
              <form
                className="mt-4 flex max-w-sm gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setSent(true);
                }}
              >
                <label htmlFor="footer-email" className="sr-only">
                  Email for the weekly tips letter
                </label>
                <input
                  id="footer-email"
                  type="email"
                  required
                  placeholder="you@college.edu"
                  className="h-11 min-w-0 flex-1 rounded-pill border-[1.5px] border-line bg-white px-4 text-base outline-none placeholder:text-muted focus:border-brand"
                />
                <Button
                                    type="submit"
                  className="!min-h-11 !px-5 !text-sm"
                >
                  {sent ? "Done ✓" : "Subscribe"}
                </Button>
              </form>
              <p className="mt-2 text-xs text-muted">
                One email on Sundays. Placement tips, no spam.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
              {Object.entries(FOOTER_LINKS).map(([title, links]) => (
                <div key={title}>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-brand-deep">
                    {title}
                  </p>
                  <ul className="mt-3 space-y-1">
                    {links.map((l) => (
                      <li key={l.href}>
                        <Link
                          href={l.href}
                          className="inline-flex min-h-8 items-center text-[15px] text-ink/85 transition-colors hover:text-brand-deep"
                        >
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* copyright left, legal centre, social right */}
          <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-ink/10 pt-6 text-xs text-ink/80 sm:flex-row">
            <p className="text-center sm:text-left">
              © 2026 {BRAND}. Made in Bengaluru. · {CONTACT.email}
            </p>
            <div className="flex items-center gap-5 uppercase tracking-wide">
              <Link
                href="/privacy"
                className="underline underline-offset-4 transition-colors hover:text-brand-deep"
              >
                Privacy
              </Link>
              <Link
                href="/terms"
                className="underline underline-offset-4 transition-colors hover:text-brand-deep"
              >
                Terms
              </Link>
              <Link
                href="/refund-policy"
                className="underline underline-offset-4 transition-colors hover:text-brand-deep"
              >
                Refunds
              </Link>
            </div>
            <div className="flex items-center gap-4">
              <a
                href="#"
                aria-label="Instagram"
                className="rounded-full p-1.5 text-ink/85 transition-colors hover:bg-brand/20 hover:text-brand-deep"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle
                    cx="17.5"
                    cy="6.5"
                    r="1"
                    fill="currentColor"
                    stroke="none"
                  />
                </svg>
              </a>
              <a
                href="#"
                aria-label="YouTube"
                className="rounded-full p-1.5 text-ink/85 transition-colors hover:bg-brand/20 hover:text-brand-deep"
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden
                >
                  <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9A28 28 0 0 0 2 12a28 28 0 0 0 .4 4.8 2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9A28 28 0 0 0 22 12a28 28 0 0 0-.4-4.8ZM10 15.2V8.8L15.6 12 10 15.2Z" />
                </svg>
              </a>
              <a
                href="#"
                aria-label="LinkedIn"
                className="rounded-full p-1.5 text-ink/85 transition-colors hover:bg-brand/20 hover:text-brand-deep"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden
                >
                  <path d="M6.5 8.5a1.75 1.75 0 1 1 0-3.5 1.75 1.75 0 0 1 0 3.5ZM5 10h3v9H5v-9Zm5 0h2.9v1.3h.04c.4-.76 1.4-1.56 2.86-1.56 3.06 0 3.7 2 3.7 4.66V19h-3v-4.1c0-.98-.02-2.24-1.36-2.24-1.37 0-1.58 1.07-1.58 2.17V19h-3v-9Z" />
                </svg>
              </a>
            </div>
          </div>
      </div>
    </footer>
  );
}

/* ───────── WhatsApp help ───────── */
export function WhatsAppButton() {
  return (
    <motion.a
      href={CONTACT.whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      initial={{ scale: 0, rotate: -90 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 16, delay: 1.2 }}
      className="group fixed bottom-24 right-4 z-30 grid h-14 w-14 place-items-center rounded-full bg-success text-white shadow-[0_14px_30px_-10px_var(--color-success)] sm:bottom-6 sm:right-6"
    ><Liquid />
      <WhatsAppIcon width={28} height={28} />
      <span className="pointer-events-none absolute right-16 hidden whitespace-nowrap rounded-pill bg-ink px-3 py-1.5 text-xs font-semibold opacity-0 transition-opacity group-hover:opacity-100 sm:block">
        Questions? Chat with us
      </span>
    </motion.a>
  );
}

/* ───────── Cookie banner ───────── */
const CONSENT_KEY = "cookie-consent";
const consentListeners = new Set<() => void>();
function readConsent() {
  return localStorage.getItem(CONSENT_KEY);
}
function writeConsent(v: string) {
  localStorage.setItem(CONSENT_KEY, v);
  consentListeners.forEach((l) => l());
}
function subscribeConsent(cb: () => void) {
  consentListeners.add(cb);
  return () => consentListeners.delete(cb);
}

function CookieBanner() {
  const consent = useSyncExternalStore(
    subscribeConsent,
    readConsent,
    () => "server",
  );
  const [settings, setSettings] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const show = consent === null;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          role="dialog"
          aria-label="Cookie preferences"
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{
            type: "spring",
            stiffness: 200,
            damping: 24,
            delay: 1.5,
          }}
          className="fixed bottom-3 left-3 right-3 z-40 max-w-md rounded-[28px] border-[1.5px] border-white bg-white/95 p-5 shadow-lift backdrop-blur-xl sm:bottom-6 sm:left-6 sm:right-auto"
        >
          <p className="font-hand text-2xl leading-none text-brand-deep">
            a quick one 🍪
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink/80">
            We use essential cookies to keep you logged in, and optional ones to
            see which pages help. Your call.
          </p>
          <AnimatePresence>
            {settings && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-3 space-y-2 rounded-2xl bg-app p-3 text-sm">
                  <p className="flex justify-between font-semibold">
                    Essential <span className="text-muted">Always on</span>
                  </p>
                  <label className="flex cursor-pointer justify-between font-semibold">
                    Analytics
                    <input
                      type="checkbox"
                      checked={analytics}
                      onChange={(e) => setAnalytics(e.target.checked)}
                      className="h-5 w-5 accent-[var(--color-ink)]"
                    />
                  </label>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="dark"
              className="!min-h-11 flex-1"
              onClick={() =>
                writeConsent(settings && !analytics ? "essential" : "all")
              }
            >
              {settings ? "Save choices" : "Accept all"}
            </Button>
            <Button
              variant="ghost"
              className="!min-h-11"
              onClick={() => writeConsent("essential")}
            >
              Reject non-essential
            </Button>
            {!settings && (
              <button
                onClick={() => setSettings(true)}
                className="min-h-11 px-2 text-sm font-bold text-brand-deep underline-offset-4 hover:underline"
              >
                Settings
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ───────── Simple page header used by inner public pages ───────── */
export function PageHeader({
  note,
  title,
  body,
  art,
  children,
}: {
  note?: string;
  title: ReactNode;
  body?: ReactNode;
  /** An icon beside the title, by its name in jelly-landing/jelly/drawings.ts. */
  art?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative mx-auto max-w-6xl px-5 pb-10 pt-6 sm:px-8 sm:pt-10">
      {art && (
        <motion.div
          aria-hidden
          initial={{ opacity: 0, y: 90, scale: 0.5, rotate: -24 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 90, damping: 10, delay: 0.15 }}
          className="pointer-events-none absolute right-10 top-2 hidden w-52 lg:block"
        >
          <Art name={art} className="animate-float w-full [--r:-5deg]" />
        </motion.div>
      )}
      {note && (
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="font-hand text-2xl leading-none text-brand-deep"
        >
          {note}
        </motion.p>
      )}
      <motion.h1
        initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ type: "spring", stiffness: 120, damping: 18 }}
        className="mt-4 max-w-3xl text-[clamp(2.2rem,1.5rem+3vw,4rem)] font-extrabold leading-[1.05]"
      >
        {title}
      </motion.h1>
      {body && (
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mt-4 max-w-2xl text-lg leading-relaxed text-ink/80"
        >
          {body}
        </motion.p>
      )}
      {children}
    </section>
  );
}
