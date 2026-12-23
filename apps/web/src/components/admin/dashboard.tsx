"use client";

/* AD-01 Dashboard and AD-09 Live monitor */

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import {
  adminCourses,
  adminTutors,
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
} from "@/lib/admin";
import { rupees } from "@/lib/site";
import { clock } from "@/lib/student";
import { useNow } from "@/lib/use-now";
import { ArrowRight, ChatIcon, ClockIcon, EyeIcon, ShareIcon, UsersIcon, VideoIcon, WifiOffIcon } from "../icons";
import { Button, Dialog, Field, SelectField, TextArea, useToast } from "../kit";
import { Chip, PageHead, Panel } from "../student/kit";
import { Avatar, LiveBadge, Segmented } from "../ui";
import { BarChart, bucket, HBars, RANGES, rangeDays, type Range } from "./charts";
import { Guard, StatTile, StatusChip, useAudit, usePatches, useStaff } from "./kit";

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
  const [range, setRange] = useState<Range>("30 days");
  const days = rangeDays(range);
  const seatsTotal = allBatches.filter((b) => b.course.status === "active").reduce((s, b) => s + b.seatsTotal, 0);
  const seatsFilled = allBatches.filter((b) => b.course.status === "active").reduce((s, b) => s + b.filled, 0);
  const failed = orders.filter((o) => o.status === "failed" && o.hoursAgo < 168).length;
  const waiting = refunds.filter((r) => r.status === "waiting").length;
  const hour = now ? new Date(now).getHours() : 12;

  const tiles = [
    { label: "Revenue today", value: dailyRevenue.at(-1)!, money: true, href: "/admin/payments", tone: "peach" as const },
    { label: "This week", value: sumLast(dailyRevenue, 7), money: true, href: "/admin/payments" },
    { label: "This month", value: sumLast(dailyRevenue, 30), money: true, href: "/admin/analytics", tone: "dark" as const },
    { label: "New signups", value: sumLast(dailySignups, 7), sub: "last 7 days", href: "/admin/users" },
    { label: "New enrollments", value: sumLast(dailyEnrollments, 7), sub: "last 7 days", href: "/admin/payments", tone: "violet" as const },
    { label: "Classes today", value: liveToday.length, sub: `${liveToday.filter((l) => l.status === "live").length} live now`, href: "/admin/live" },
    { label: "Seats filled", value: Math.round((seatsFilled / seatsTotal) * 100), suffix: "%", sub: `${seatsFilled} of ${seatsTotal} seats`, href: "/admin/batches", tone: "mint" as const },
    { label: "Refunds waiting", value: waiting, sub: "reply within 2 working days", href: "/admin/refunds", tone: waiting ? ("butter" as const) : undefined },
    { label: "Failed payments", value: failed, sub: "last 7 days", href: "/admin/payments?status=failed", tone: failed ? ("blush" as const) : undefined },
  ];

  return (
    <Guard perm="dashboard">
      <PageHead
        title={`Good ${hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"}, ${staff.name.split(" ")[0]}`}
        note={
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-success" aria-hidden />
            Updates every minute · {secs < 5 ? "just now" : `${secs}s ago`}
          </span>
        }
        action={
          <Button variant="ghost" onClick={refresh}>
            Refresh
          </Button>
        }
      />

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((t, i) => (
          <li key={t.label} className={i === 0 ? "col-span-2 sm:col-span-1" : ""}>
            <StatTile {...t} i={i} />
          </li>
        ))}
      </ul>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ClassesToday now={now} />
        <Alerts />

        <Panel className="lg:col-span-8" aria-labelledby="trend-h">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="trend-h" className="text-lg font-extrabold">
              Revenue and enrollments
            </h2>
            <Segmented label="Date range" options={RANGES} value={range} onChange={setRange} />
          </div>
          {now ? (
            <div className="mt-4 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div>
                <p className="mb-2 text-sm font-semibold">
                  Revenue <span className="font-normal text-muted">· {rupees(sumLast(dailyRevenue, days))} total</span>
                </p>
                <BarChart title={`Revenue, last ${range}`} data={bucket(dailyRevenue, now, days)} format={compact} tone="peach" />
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">
                  Enrollments <span className="font-normal text-muted">· {sumLast(dailyEnrollments, days)} total</span>
                </p>
                <BarChart title={`Enrollments, last ${range}`} data={bucket(dailyEnrollments, now, days)} format={(v) => String(v)} />
              </div>
            </div>
          ) : (
            <div className="skeleton mt-4 h-52 rounded-2xl" />
          )}
        </Panel>

        <Approvals />

        <Panel className="lg:col-span-6" aria-labelledby="top-c">
          <h2 id="top-c" className="mb-3 text-lg font-extrabold">
            Top courses
          </h2>
          <HBars data={[...adminCourses].filter((c) => c.status === "published").sort((a, b) => b.students - a.students).slice(0, 5).map((c) => ({ label: c.title, value: c.students }))} format={(v) => v.toLocaleString("en-IN")} note={() => "students"} />
        </Panel>
        <Panel className="lg:col-span-6" aria-labelledby="top-t">
          <h2 id="top-t" className="mb-3 text-lg font-extrabold">
            Top tutors
          </h2>
          <HBars tone="peach" data={[...adminTutors].sort((a, b) => b.earningsPaise - a.earningsPaise).slice(0, 5).map((t) => ({ label: t.name, value: t.earningsPaise }))} format={compact} note={(d) => `★ ${adminTutors.find((t) => t.name === d.label)?.rating}`} />
        </Panel>
      </div>
    </Guard>
  );
}

function ClassesToday({ now }: { now: number }) {
  const order: LiveStatus[] = ["delayed", "live", "scheduled", "done"];
  const list = [...liveToday].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  return (
    <Panel className="lg:col-span-7" aria-labelledby="today-h">
      <div className="flex items-center justify-between gap-2">
        <h2 id="today-h" className="text-lg font-extrabold">
          Classes today
        </h2>
        <Link href="/admin/live" className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-brand-deep">
          Live monitor <ArrowRight width={15} height={15} />
        </Link>
      </div>
      <ul className="mt-2 divide-y divide-line">
        {list.map((l) => (
          <li key={l.id} className="flex items-center gap-3 py-3">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${l.status === "delayed" ? "bg-danger text-white" : l.status === "live" ? "bg-live/15 text-live" : "bg-ink/5 text-muted"}`}>
              <VideoIcon width={17} height={17} />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block truncate">{l.title}</b>
              <span className="block truncate text-sm text-muted">
                {l.tutor} · {now ? new Date(now + l.startMin * 60_000).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : ""}
              </span>
            </span>
            {l.status === "live" ? <LiveBadge /> : <StatusChip s={l.status} map={LIVE_CHIP} />}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Alerts() {
  const delayed = liveToday.filter((l) => l.status === "delayed");
  const mismatched = orders.filter((o) => o.mismatch);
  const stuck = orders.filter((o) => o.webhookStuck);
  const items = [
    ...delayed.map((l) => ({ id: l.id, tone: "danger", text: `${l.tutor} has not started "${l.title}", ${-l.startMin} min past start`, href: "/admin/live" })),
    ...mismatched.map((o) => ({ id: o.id, tone: "danger", text: `Payment mismatch on ${o.id}: gateway says paid, we say ${o.status}`, href: `/admin/payments?q=${o.id}` })),
    ...stuck.map((o) => ({ id: `w${o.id}`, tone: "warning", text: `Webhook stuck for ${o.id} (3 retries)`, href: `/admin/payments?q=${o.id}` })),
    { id: "job1", tone: "warning", text: "Recording copy to replays failed for 1 session. Retrying at the next run.", href: "/admin/audit" },
  ];
  return (
    <Panel className="lg:col-span-5" aria-labelledby="alerts-h">
      <h2 id="alerts-h" className="flex items-center gap-2 text-lg font-extrabold">
        Alerts <span className="grid h-6 min-w-6 place-items-center rounded-pill bg-danger px-1.5 text-xs text-white">{items.length}</span>
      </h2>
      <ul className="mt-3 space-y-2">
        {items.map((a, i) => (
          <motion.li key={a.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
            <Link href={a.href} className={`flex items-start gap-3 rounded-2xl p-3 text-sm transition-colors ${a.tone === "danger" ? "bg-danger/10 hover:bg-danger/15" : "bg-butter/35 hover:bg-butter/50"}`}>
              <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-white ${a.tone === "danger" ? "bg-danger" : "bg-warning"}`} aria-hidden>
                !
              </span>
              <span className="min-w-0 flex-1">
                <span className="sr-only">{a.tone === "danger" ? "Urgent: " : "Warning: "}</span>
                {a.text}
              </span>
            </Link>
          </motion.li>
        ))}
      </ul>
    </Panel>
  );
}

function Approvals() {
  const apps = applications.filter((a) => a.status === "new" || a.status === "review");
  const courses = adminCourses.filter((c) => c.status === "pending");
  return (
    <Panel className="lg:col-span-4" aria-labelledby="appr-h">
      <h2 id="appr-h" className="text-lg font-extrabold">
        Pending approvals
      </h2>
      <p className="mt-3 text-xs font-bold uppercase tracking-wider text-muted">Tutors</p>
      <ul className="mt-1 space-y-1">
        {apps.map((a) => (
          <li key={a.id}>
            <Link href={`/admin/tutor-applications?id=${a.id}`} className="flex min-h-12 items-center gap-3 rounded-2xl px-2 hover:bg-white">
              <Avatar seed={a.seed} size={34} ring={false} />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{a.name}</span>
              <Chip tone={a.status === "new" ? "brand" : "violet"}>{a.status === "new" ? "New" : "In review"}</Chip>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs font-bold uppercase tracking-wider text-muted">Courses</p>
      <ul className="mt-1 space-y-1">
        {courses.map((c) => (
          <li key={c.id}>
            <Link href={`/admin/courses/${c.id}/review`} className="flex min-h-12 items-center justify-between gap-3 rounded-2xl px-2 text-sm hover:bg-white">
              <span className="min-w-0 truncate font-semibold">{c.title}</span>
              <span className="shrink-0 text-xs text-muted">{c.tutor}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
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
      <ul className="divide-y divide-line rounded-card border-[1.5px] border-white bg-white/85 px-4">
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
    <article className={`flex h-full flex-col rounded-card border-[1.5px] p-5 ${late ? "border-danger bg-danger/10" : "border-ink bg-ink text-white"}`}>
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
      <div className="mt-4 grid grid-cols-2 gap-2">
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
