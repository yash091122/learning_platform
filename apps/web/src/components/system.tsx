"use client";

/* Part G system screens: SH-01 not found, SH-02 something went wrong, SH-03 access denied, SH-04 maintenance. */

import { Liquid } from "./liquid-glass";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useState, type ComponentType, type ReactNode } from "react";
import { clearSession, roleHome, type Role } from "@/lib/mock-auth";
import { STATUS_URL } from "@/lib/site";
import { useNow, useStored } from "@/lib/use-now";
import { CheckIcon, ExternalIcon, SearchIcon } from "./icons";
import {
  Glint,
  LostMap,
  Padlock,
  Sparkle,
  Toolkit,
  Unplugged,
} from "./illustrations";
import { Backdrop } from "./glass";
import { Button, ButtonLink, useToast } from "./kit";
import { Glass } from "./glass";

type Art = ComponentType<{ className?: string }>;

/* Shared frame: floating illustration, optional big code, title, text, actions.
   `inline` sits inside an app shell; otherwise it fills the page with its own backdrop. */
function SystemScreen({
  art: ArtC,
  code,
  title,
  children,
  inline,
}: {
  art: Art;
  code?: string;
  title: string;
  children: ReactNode;
  inline?: boolean;
}) {
  const body = (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 220, damping: 24 }}
      className="wob relative mx-auto w-full max-w-xl rounded-card px-5 py-8 text-center sm:px-10 sm:py-10"
    >
      <Glass most={32} />
      <div className="relative mx-auto w-40 sm:w-48">
        <Sparkle className="absolute -left-6 top-2 w-6" />
        <Glint
          className="absolute -right-4 bottom-6 w-5"
          delay={700}
          color="var(--color-violet)"
        />
        <motion.div
          initial={{ rotate: -8, scale: 0.6, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          transition={{
            type: "spring",
            stiffness: 180,
            damping: 12,
            delay: 0.1,
          }}
        >
          <ArtC className="animate-float w-full" />
        </motion.div>
      </div>
      {code && (
        <p
          aria-hidden
          className="fluid-stat mt-2 flex justify-center font-extrabold tracking-tight"
        >
          {code.split("").map((c, i) => (
            <motion.span
              key={i}
              className="inline-block"
              initial={{ y: 40, opacity: 0, rotate: 12 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              transition={{
                type: "spring",
                stiffness: 260,
                damping: 14,
                delay: 0.2 + i * 0.08,
              }}
            >
              {c}
            </motion.span>
          ))}
        </p>
      )}
      <h1 className="mt-2 text-[clamp(1.5rem,1.2rem+1vw,2rem)] font-extrabold leading-tight tracking-tight">
        {title}
      </h1>
      {children}
    </motion.div>
  );
  if (inline) return <section className="px-1 py-8 sm:py-12">{body}</section>;
  return (
    <main
      id="main"
      className="relative grid min-h-dvh grid-cols-[minmax(0,1fr)] place-items-center px-4 py-10"
    >
      <Backdrop />
      {body}
    </main>
  );
}

const Actions = ({ children }: { children: ReactNode }) => (
  <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row sm:flex-wrap [&>span>a]:w-full sm:[&>span>a]:w-auto">
    {children}
  </div>
);

/* ═════════ SH-01 Page not found ═════════ */
export function NotFoundScreen() {
  return (
    <SystemScreen art={LostMap} code="404" title="This page wandered off">
      <p className="mt-2 text-muted">
        The link may be old or mistyped. Search for a course, or head back home.
      </p>
      <form
        action="/courses"
        role="search"
        className="mx-auto mt-6 flex max-w-md items-center gap-2 rounded-pill border-[1.5px] border-line bg-white p-1.5 pl-4 focus-within:border-ink/40"
      >
        <SearchIcon width={18} height={18} className="shrink-0 text-muted" />
        <label htmlFor="nf-q" className="sr-only">
          Search courses
        </label>
        <input
          id="nf-q"
          name="q"
          type="search"
          placeholder="Try “DSA” or “aptitude”"
          className="min-h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
        />
        <button className="min-h-11 shrink-0 rounded-pill bg-ink px-5 text-sm font-bold text-white"><Liquid />
          Search
        </button>
      </form>
      <Actions>
        <ButtonLink href="/">Go home</ButtonLink>
        <ButtonLink href="/courses" variant="ghost">
          Browse courses
        </ButtonLink>
      </Actions>
    </SystemScreen>
  );
}

/* ═════════ SH-02 Something went wrong ═════════ */
/* Server errors carry a digest that matches the server log; client errors get a stable hash of the error. */
export function errorRef(e: unknown) {
  const digest =
    e instanceof Error && "digest" in e && typeof e.digest === "string"
      ? e.digest
      : null;
  if (digest) return `ERR-${digest.slice(0, 8).toUpperCase()}`;
  const src = e instanceof Error ? `${e.name}:${e.message}` : String(e);
  let h = 2166136261;
  for (let i = 0; i < src.length; i++)
    h = Math.imul(h ^ src.charCodeAt(i), 16777619);
  return `ERR-${(h >>> 0).toString(36).toUpperCase().padStart(7, "0")}`;
}

export function ErrorScreen({
  error,
  retry,
  support = "/contact",
  home = "/",
  inline,
}: {
  error: unknown;
  retry: () => void;
  support?: string;
  home?: string;
  inline?: boolean;
}) {
  const toast = useToast();
  const ref = errorRef(error);
  const [copied, setCopied] = useState(false);
  const [trying, setTrying] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ref);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        tone: "error",
        text: "Could not copy. Select the code to copy it.",
      });
    }
  };
  return (
    <SystemScreen art={Unplugged} title="Something went wrong" inline={inline}>
      <p className="mt-2 text-muted">
        Sorry, that one is on us. Try again in a moment. If it keeps happening,
        send us the code below.
      </p>
      <div className="mx-auto mt-5 inline-flex items-center gap-1 rounded-pill bg-ink/5 py-1 pl-4 pr-1 text-sm">
        <span className="text-muted">Error code</span>
        <span className="select-all font-mono font-bold">{ref}</span>
        <button
          onClick={copy}
          aria-label="Copy error code"
          className="ml-1 inline-flex min-h-9 items-center gap-1 rounded-pill px-3 text-xs font-bold hover:bg-white"
        >
          {copied ? (
            <>
              <CheckIcon width={13} height={13} strokeWidth={3} /> Copied
            </>
          ) : (
            "Copy"
          )}
        </button>
      </div>
      <Actions>
        <Button
          loading={trying}
          onClick={() => {
            setTrying(true);
            setTimeout(() => (setTrying(false), retry()), 400);
          }}
        >
          Try again
        </Button>
        <ButtonLink href={support} variant="ghost">
          Contact support
        </ButtonLink>
      </Actions>
      <Link
        href={home}
        className="mt-4 inline-block text-sm font-bold text-muted underline-offset-2 hover:text-ink hover:underline"
      >
        Go home
      </Link>
    </SystemScreen>
  );
}

/* ═════════ SH-03 Access denied ═════════ */
const AREA: Record<Role, string> = {
  student: "students",
  tutor: "tutors",
  admin: "the admin team",
};
export function AccessDenied({
  area,
  signedInAs,
}: {
  area: Role;
  signedInAs?: { email: string; role: Role };
}) {
  const router = useRouter();
  const path = usePathname();
  const switchAccount = () => {
    clearSession();
    router.push(`/login?next=${encodeURIComponent(path)}`);
  };
  return (
    <SystemScreen art={Padlock} code="403" title="This page is not open to you">
      <p className="mt-2 text-muted">
        It is for {AREA[area]}.{" "}
        {signedInAs ? (
          <>
            You are signed in as <b className="text-ink">{signedInAs.email}</b>.
          </>
        ) : (
          "Sign in with an account that has access."
        )}
      </p>
      <Actions>
        <ButtonLink href={signedInAs ? roleHome(signedInAs.role) : "/"}>
          Go to my dashboard
        </ButtonLink>
        <Button variant="ghost" onClick={switchAccount}>
          Switch account
        </Button>
      </Actions>
    </SystemScreen>
  );
}

/* ═════════ SH-04 Maintenance ═════════ */
const timeFmt = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  day: "numeric",
  month: "short",
  timeZone: "Asia/Kolkata",
});
function left(ms: number) {
  const m = Math.ceil(ms / 60_000);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`;
}

export function MaintenanceScreen({
  until,
  note,
}: {
  until?: string;
  note?: string;
}) {
  const now = useNow(15_000);
  const back = until ? new Date(until).getTime() : NaN;
  const known = Number.isFinite(back);
  const overdue = known && now > 0 && now >= back;
  return (
    <SystemScreen art={Toolkit} title="We are tuning things up">
      <p className="mt-2 text-muted">
        {note ||
          "The site is down for planned maintenance. Your courses, recordings and payments are safe."}
      </p>
      <div className="mx-auto mt-6 grid max-w-sm grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-[22px] bg-violet-soft p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-violet-deep">
            Back by
          </p>
          <p className="mt-1 text-lg font-extrabold">
            {known ? `${timeFmt.format(back)} IST` : "Very soon"}
          </p>
        </div>
        <div className="rounded-[22px] bg-brand-soft p-4" aria-live="polite">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-deep">
            Time left
          </p>
          <p className="mt-1 text-lg font-extrabold tabular-nums">
            {!known || now === 0
              ? "—"
              : overdue
                ? "Any minute now"
                : left(back - now)}
          </p>
        </div>
      </div>
      <Actions>
        <ButtonLink href={STATUS_URL} variant="dark">
          Live status <ExternalIcon width={15} height={15} />
        </ButtonLink>
        <Button variant="ghost" onClick={() => location.reload()}>
          Check again
        </Button>
      </Actions>
      <p className="mt-4 text-xs text-muted">
        Live classes already running are not affected.
      </p>
    </SystemScreen>
  );
}

/* Shows the maintenance screen in place of a shell while the admin switch is on.
   The real check happens at the edge (proxy) before any page loads; live classes stay reachable. */
type MaintState = {
  maintenance?: boolean;
  maintenanceUntil?: string;
  maintenanceNote?: string;
};
export const useMaintenance = () =>
  useStored<MaintState>("admin-settings", {})[0];

export function MaintenanceGate({ children }: { children: ReactNode }) {
  const m = useMaintenance();
  const path = usePathname();
  if (m.maintenance && !/\/live\//.test(path))
    return (
      <MaintenanceScreen until={m.maintenanceUntil} note={m.maintenanceNote} />
    );
  return <>{children}</>;
}
