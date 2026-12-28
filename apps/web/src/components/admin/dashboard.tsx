"use client";

/* AD-01 Dashboard and AD-09 Live monitor */

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import {
  adminCourses,
  allBatches,
  applications,
  dailyEnrollments,
  dailyRevenue,
  dailySignups,
  getABatch,
  liveToday,
  orders,
  refunds,
  sumLast,
  type ALive,
  type LiveStatus,
  type Perm,
} from "@/lib/admin";
import { rupees } from "@/lib/site";
import { clock } from "@/lib/student";
import { useNow } from "@/lib/use-now";
import { ChatIcon, ClockIcon, EyeIcon, ShareIcon, UsersIcon, VideoIcon, WifiOffIcon } from "../icons";
import { Column, Columns, Heading, HomeHeader, HomeHero, Todos, type Todo } from "../home-kit";
import { Button, ButtonLink, Dialog, Field, SelectField, TextArea, useToast } from "../kit";
import { Counter } from "../motion";
import { Chip, PageHead } from "../student/kit";
import { LiveBadge, Segmented } from "../ui";
import { BarChart, bucket, RANGES, rangeDays, type Range } from "./charts";
import { Guard, StatusChip, useAudit, usePatches, useStaff } from "./kit";
import { Glass } from "../glass";

const LIVE_CHIP: Record<LiveStatus, ["mint" | "danger" | "violet" | "muted", string]> = { live: ["mint", "Live"], delayed: ["danger", "Not started"], scheduled: ["violet", "Scheduled"], done: ["muted", "Done"] };
const compact = (paise: number) => {
  const r = paise / 100;
  return r >= 1e7 ? `₹${(r / 1e7).toFixed(1)}Cr` : r >= 1e5 ? `₹${(r / 1e5).toFixed(1)}L` : r >= 1e3 ? `₹${Math.round(r / 1e3)}k` : `₹${Math.round(r)}`;
};

/* "Refreshes every 60 seconds": in production this refetches; here it re-reads the mock */
function useRefresh() {
  const now = useNow(1000);
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (now && (!at || now - at >= 60_000)) {
      const t = setTimeout(() => setAt(now), 0);
      return () => clearTimeout(t);
    }
  }, [now, at]);
  return { now, secs: at && now ? Math.floor((now - at) / 1000) : 0, refresh: () => setAt(now) };
}

export function AdminDashboard() {
  const staff = useStaff();
  const { now, secs, refresh } = useRefresh();
  const hour = now ? new Date(now).getHours() : 12;
  return (
    <Guard perm="dashboard">
      <HomeHeader
        hello={`Good ${hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"}, ${staff.name.split(" ")[0]}`}
        note={<span className="max-sm:hidden"> · Updated {secs < 5 ? "just now" : `${secs}s ago`}</span>}
      >
        <Button variant="ghost" className="text-sm" onClick={refresh}>
          Refresh
        </Button>
      </HomeHeader>
      <ClassesNow />
      <div className="mt-8 space-y-14 lg:mt-4">
        <NeedsYou />
        <Numbers />
        <Revenue now={now} />
      </div>
    </Guard>
  );
}

/* Classes come first: a class that has not started cannot wait. */
function ClassesNow() {
  const live = liveToday.filter((l) => l.status === "live");
  const late = liveToday.filter((l) => l.status === "delayed");
  const [first] = late;
  return (
    <HomeHero
      eyebrow={first ? <span className="text-danger">Needs you now</span> : "Classes today"}
      title={first ? `${late.length} class${late.length > 1 ? "es have" : " has"} not started` : "All classes on time"}
      word={`${live.length} live`}
      art="cap"
      actions={
        <ButtonLink href="/admin/live" size="lg" arrow>
          Open live monitor
        </ButtonLink>
      }
    >
      {first ? (
        <>
          {first.title} with {first.tutor}
          <br />
          {-first.startMin} min late, {first.viewers} students waiting
        </>
      ) : (
        `${live.length} live now, ${liveToday.length} today`
      )}
    </HomeHero>
  );
}

function NeedsYou() {
  const { can } = useStaff();
  const items: (Todo & { n: number; perm: Perm })[] = [
    { perm: "payments", n: orders.filter((o) => o.mismatch || o.webhookStuck).length, title: "payments that do not match", href: "/admin/payments", art: "magnifier", urgent: true },
    { perm: "refunds", n: refunds.filter((r) => r.status === "waiting").length, title: "refunds waiting for a reply", href: "/admin/refunds", art: "coin" },
    { perm: "payments", n: orders.filter((o) => o.status === "failed" && o.hoursAgo < 168).length, title: "failed payments this week", href: "/admin/payments?status=failed", art: "phone" },
    { perm: "applications", n: applications.filter((a) => a.status === "new" || a.status === "review").length, title: "tutor applications to review", href: "/admin/tutor-applications", art: "people" },
    { perm: "courses", n: adminCourses.filter((c) => c.status === "pending").length, title: "courses to approve", href: "/admin/courses", art: "book" },
    { perm: "audit", n: 1, title: "recording not copied, trying again", href: "/admin/audit", art: "camera" },
  ];
  return (
    <section aria-labelledby="needs">
      <Heading id="needs">Needs you</Heading>
      <Todos items={items.filter((i) => i.n > 0 && can(i.perm))} />
    </section>
  );
}

function Numbers() {
  const { can } = useStaff();
  const active = allBatches.filter((b) => b.course.status === "active");
  const total = active.reduce((s, b) => s + b.seatsTotal, 0);
  const filled = active.reduce((s, b) => s + b.filled, 0);
  const list: { label: string; value: number; money?: boolean; unit?: string; sub: string; href: string; perm: Perm }[] = [
    { label: "Revenue today", value: dailyRevenue.at(-1)! / 100, money: true, sub: `${compact(sumLast(dailyRevenue, 7))} in 7 days`, href: "/admin/payments", perm: "payments" },
    { label: "Revenue in 30 days", value: sumLast(dailyRevenue, 30) / 100, money: true, sub: `${sumLast(dailyEnrollments, 30)} enrollments`, href: "/admin/analytics", perm: "analytics" },
    { label: "Enrollments in 7 days", value: sumLast(dailyEnrollments, 7), sub: `${sumLast(dailySignups, 7)} new signups`, href: "/admin/users", perm: "users" },
    { label: "Seats filled", value: Math.round((filled / total) * 100), unit: "%", sub: `${filled} of ${total} seats`, href: "/admin/batches", perm: "batches" },
  ];
  return (
    <section aria-labelledby="numbers">
      <Heading id="numbers">The numbers</Heading>
      <Columns cols={4}>
        {list.map((t) => (
          <Column key={t.label} href={can(t.perm) ? t.href : undefined}>
            <span className="block text-sm text-muted">{t.label}</span>
            <span className="mt-1 block font-head text-[clamp(1.75rem,1.3rem+1vw,2.25rem)] font-extrabold leading-tight tracking-tight">
              {t.money && <span className="font-sans">₹</span>}
              <Counter value={Math.round(t.value)} grouped />
              {t.unit}
            </span>
            <span className="mt-1 block text-sm text-muted">{t.sub}</span>
          </Column>
        ))}
      </Columns>
    </section>
  );
}

function Revenue({ now }: { now: number }) {
  const [range, setRange] = useState<Range>("30 days");
  const days = rangeDays(range);
  return (
    <section aria-labelledby="revenue">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="revenue" className="text-xl sm:text-2xl">
          Revenue
        </h2>
        <Segmented label="Date range" options={RANGES} value={range} onChange={setRange} />
      </div>
      <p className="mb-6 mt-1 text-muted">
        {rupees(sumLast(dailyRevenue, days))} in {range}
      </p>
      {now ? <BarChart title={`Revenue, last ${range}`} data={bucket(dailyRevenue, now, days)} format={compact} today height={220} /> : <div className="skeleton h-56 rounded-2xl" />}
    </section>
  );
}

/* ═════════ AD-09 Live monitor ═════════ */
type LiveState = { issue?: string; backupSent?: boolean; status?: LiveStatus; id: string };
const ISSUES = ["Audio problem", "Video frozen", "Tutor not visible", "Wrong slides", "Started late", "Other"];

export function LiveMonitor() {
  const now = useNow(1000);
  const [opened, setOpened] = useState(0);
  useEffect(() => {
    if (now && !opened) {
      const t = setTimeout(() => setOpened(now), 0);
      return () => clearTimeout(t);
    }
  }, [now, opened]);
  const { list, patch } = usePatches<ALive & LiveState>("admin-live", liveToday);
  const active = list.filter((l) => l.status === "live" || l.status === "delayed").sort((a, b) => Number(b.status === "delayed") - Number(a.status === "delayed"));
  const rest = list.filter((l) => l.status === "scheduled" || l.status === "done");
  const since = opened && now ? (now - opened) / 60_000 : 0;
  return (
    <Guard perm="live">
      <PageHead title="Live monitor" note={`${active.filter((l) => l.status === "live").length} live · ${active.filter((l) => l.status === "delayed").length} not started on time`} />
      {active.length ? (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence>
            {active.map((l, i) => (
              <motion.li key={l.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <LiveCard l={l} runMins={-l.startMin + since} onPatch={(p) => patch(l.id, p)} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <div className="rounded-card border-[1.5px] border-dashed border-line p-10 text-center text-muted">No classes are running right now.</div>
      )}
      <h2 className="mb-2 mt-8 text-lg font-extrabold">Later and earlier today</h2>
      <div className="wob relative">
        <Glass most={32} />
        <ul className="divide-y divide-line rounded-card px-4">
          {rest.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="min-w-0 flex-1">
                <b className="block truncate">{l.title}</b>
                <span className="text-sm text-muted">
                  {l.tutor} · {now ? new Date((opened || now) + l.startMin * 60_000).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : ""}
                  {l.status === "done" && ` · peak ${l.viewers} viewers`}
                </span>
              </span>
              <StatusChip s={l.status} map={LIVE_CHIP} />
            </li>
          ))}
        </ul>
      </div>
    </Guard>
  );
}

function Health({ level }: { level: number }) {
  const label = ["No signal", "Poor", "Fair", "Good"][level];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-bold" aria-label={`Stream health: ${label}`}>
      <span className="flex items-end gap-0.5" aria-hidden>
        {[1, 2, 3].map((b) => (
          <span key={b} className={`w-1.5 rounded-sm ${b <= level ? (level === 1 ? "bg-warning" : "bg-success") : "bg-current opacity-20"}`} style={{ height: 4 + b * 4 }} />
        ))}
      </span>
      {label}
    </span>
  );
}

function LiveCard({ l, runMins, onPatch }: { l: ALive & LiveState; runMins: number; onPatch: (p: Partial<LiveState>) => void }) {
  const toast = useToast();
  const { log } = useAudit();
  const [dialog, setDialog] = useState<"watch" | "message" | "issue" | "backup" | null>(null);
  const [msg, setMsg] = useState("");
  const [issue, setIssue] = useState(ISSUES[0]);
  const [note, setNote] = useState("");
  const late = l.status === "delayed";
  const b = getABatch(l.batchId);
  return (
    <article className={`flex h-full flex-col rounded-card border-[1.5px] p-5 ${late ? "border-danger bg-white" : "border-ink bg-ink text-white"}`}>
      <div className="flex items-start justify-between gap-2">
        {late ? (
          <Chip tone="danger">
            <ClockIcon width={12} height={12} /> Not started · {Math.round(runMins)} min late
          </Chip>
        ) : (
          <LiveBadge />
        )}
        {l.issue && <Chip tone="butter">{l.issue}</Chip>}
      </div>
      <h3 className="mt-3 text-lg font-extrabold leading-tight">{l.title}</h3>
      <p className={`text-sm ${late ? "text-muted" : "text-white/65"}`}>
        {l.tutor} · {b?.course.title}
      </p>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className={`rounded-2xl py-2 ${late ? "bg-white" : "bg-white/10"}`}>
          <dt className={`text-[11px] ${late ? "text-muted" : "text-white/60"}`}>Viewers</dt>
          <dd className="flex items-center justify-center gap-1 text-lg font-extrabold">
            <UsersIcon width={14} height={14} />
            {l.viewers}
          </dd>
        </div>
        <div className={`rounded-2xl py-2 ${late ? "bg-white" : "bg-white/10"}`}>
          <dt className={`text-[11px] ${late ? "text-muted" : "text-white/60"}`}>{late ? "Waiting" : "Running"}</dt>
          <dd className="text-lg font-extrabold tabular-nums">{clock(Math.max(0, Math.round(runMins * 60)))}</dd>
        </div>
        <div className={`grid place-items-center rounded-2xl py-2 ${late ? "bg-white" : "bg-white/10"}`}>
          <dt className="sr-only">Stream</dt>
          <dd>{late ? <span className="inline-flex items-center gap-1 text-xs font-bold text-danger"><WifiOffIcon width={14} height={14} /> No stream</span> : <Health level={l.health} />}</dd>
        </div>
      </dl>
      <div className="mt-4 grid grid-cols-2 gap-2 [&_.gbtn]:whitespace-nowrap [&_.gbtn]:px-2 [&_.gbtn]:!text-base [&_.gbtn]:[--fill:var(--color-press)]">
        <Button variant={late ? "ghost" : "light"} disabled={late} onClick={() => setDialog("watch")}>
          <EyeIcon width={15} height={15} /> Watch
        </Button>
        <Button variant={late ? "dark" : "light"} onClick={() => setDialog("message")}>
          <ChatIcon width={15} height={15} /> Message
        </Button>
        <Button variant={late ? "ghost" : "light"} onClick={() => setDialog("issue")}>
          Mark issue
        </Button>
        <Button variant={late ? "primary" : "light"} disabled={l.backupSent} onClick={() => setDialog("backup")}>
          <ShareIcon width={15} height={15} /> {l.backupSent ? "Link sent" : "Backup link"}
        </Button>
      </div>

      <Dialog open={dialog === "watch"} onClose={() => setDialog(null)} title={`Watching: ${l.title}`} wide>
        <div className="relative grid aspect-video place-items-center overflow-hidden rounded-2xl bg-ink text-white">
          <span className="absolute left-3 top-3">
            <LiveBadge />
          </span>
          <span className="text-center text-sm text-white/70">
            <VideoIcon width={36} height={36} className="mx-auto mb-2" />
            The live stream plays here
          </span>
        </div>
        <p className="mt-3 text-sm text-muted">You are a hidden viewer. You are not in the viewer count, and the tutor and students cannot see you.</p>
      </Dialog>

      <Dialog open={dialog === "message"} onClose={() => setDialog(null)} title={`Message ${l.tutor}`}>
        <TextArea label="Message" rows={3} autoFocus value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={late ? "Your class was due to start. Are you joining?" : ""} />
        <p className="mt-2 text-xs text-muted">Sent as a WhatsApp and an in-app alert. Only the tutor sees it.</p>
        <Button className="mt-4 w-full" disabled={msg.trim().length < 3} onClick={() => (setDialog(null), setMsg(""), toast({ tone: "success", text: `Sent to ${l.tutor.split(" ")[0]}` }))}>
          Send
        </Button>
      </Dialog>

      <Dialog open={dialog === "issue"} onClose={() => setDialog(null)} title="Mark an issue">
        <SelectField label="What is wrong?" options={ISSUES} value={issue} onChange={(e) => setIssue(e.target.value)} />
        <Field label="Note" optional className="mt-3" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button
          className="mt-4 w-full"
          onClick={() => {
            onPatch({ issue });
            log({ action: "Marked class issue", target: l.title, after: `${issue}${note ? `: ${note}` : ""}` });
            setDialog(null);
            setNote("");
            toast({ tone: "success", text: "Issue logged. It shows on the session report." });
          }}
        >
          Save issue
        </Button>
      </Dialog>

      <Dialog open={dialog === "backup"} onClose={() => setDialog(null)} title="Share the backup link?">
        <p className="text-muted">
          Every student in this batch ({b?.filled ?? l.viewers}) gets the backup link by WhatsApp and in the app. Use it when the main stream is down.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setDialog(null)}>
            Cancel
          </Button>
          <Button
            variant="dark"
            onClick={() => {
              onPatch({ backupSent: true });
              log({ action: "Shared backup link", target: l.title, after: `${b?.filled ?? l.viewers} students` });
              setDialog(null);
              toast({ tone: "success", text: "Backup link sent" });
            }}
          >
            Send to students
          </Button>
        </div>
      </Dialog>
    </article>
  );
}
