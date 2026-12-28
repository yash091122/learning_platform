"use client";

/* AD-17 Analytics, AD-19 Settings, AD-20 Audit log */

import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import {
  adminCourses,
  adminTutors,
  dailyEnrollments,
  dailyRevenue,
  dailySignups,
  PROVIDERS,
  series,
  settingsSeed,
  sumLast,
  type PlatformSettings,
} from "@/lib/admin";
import { fill, MESSAGES, SAMPLE } from "@/lib/messages";
import { BRAND } from "@/lib/site";
import { useNow, useStored } from "@/lib/use-now";
import { BrandMark, CheckIcon, ExternalIcon, LockIcon } from "../icons";
import {
  Button,
  EmptyState,
  Field,
  SelectField,
  TextArea,
  useToast,
} from "../kit";
import { Chip, PageHead, Panel, PillTabs, SearchBox } from "../student/kit";
import { Segmented, Toggle } from "../ui";
import {
  BarChart,
  bucket,
  HBars,
  RANGES,
  rangeDays,
  TableView,
  type Range,
} from "./charts";
import {
  Confirm,
  csv,
  DataTable,
  Guard,
  StatTile,
  Toolbar,
  useAgo,
  useAudit,
  type LiveEntry,
} from "./kit";

/* ═════════ AD-17 Analytics ═════════ */
const A_TABS = [
  "Funnel",
  "Revenue",
  "Attendance",
  "Courses and tutors",
  "AI usage",
  "Video",
] as const;
const AI_COST_PAISE = 40; // per question, model + infra
const LIVE_COST_PER_K = 9_000; // paise per 1,000 viewer-minutes
const compact = (paise: number) => {
  const r = paise / 100;
  return r >= 1e5
    ? `₹${(r / 1e5).toFixed(1)}L`
    : r >= 1e3
      ? `₹${Math.round(r / 1e3)}k`
      : `₹${Math.round(r)}`;
};
const aiDaily = series(90, 620, 180, 7);
const videoDaily = series(90, 48_000, 14_000, 4); // viewer-minutes
const attendanceWeekly = series(13, 74, 6, 2).map((v) => Math.min(96, v));

export function AdminAnalytics() {
  const now = useNow(60_000);
  const [tab, setTab] = useState<(typeof A_TABS)[number]>("Funnel");
  const [range, setRange] = useState<Range>("30 days");
  const [courseF, setCourseF] = useState("All courses");
  const days = rangeDays(range);
  const published = adminCourses.filter((c) => c.status === "published");
  const share =
    courseF === "All courses"
      ? 1
      : 0.06 + (published.findIndex((c) => c.title === courseF) % 5) * 0.03;
  const scale = (a: number[]) => a.map((v) => Math.round(v * share));
  const rev = scale(dailyRevenue);
  const enr = scale(dailyEnrollments);
  const signups = Math.round(sumLast(dailySignups, days) * share);
  const paid = sumLast(enr, days);
  const funnel = [
    { label: "Visited a course page", value: signups * 9 },
    { label: "Signed up", value: signups },
    { label: "Started checkout", value: Math.round(paid * 1.7) },
    { label: "Paid", value: paid },
  ];

  const exportTab = () => {
    if (tab === "Funnel")
      csv(
        "funnel.csv",
        ["Step", "People"],
        funnel.map((f) => [f.label, f.value]),
      );
    else if (tab === "Revenue" && now)
      csv(
        "revenue.csv",
        ["Period", "Revenue (INR)"],
        bucket(rev, now, days).map((p) => [p.label, p.value / 100]),
      );
    else if (tab === "AI usage" && now)
      csv(
        "ai-usage.csv",
        ["Period", "Questions", "Cost (INR)"],
        bucket(aiDaily, now, days).map((p) => [
          p.label,
          p.value,
          (p.value * AI_COST_PAISE) / 100,
        ]),
      );
    else if (tab === "Video" && now)
      csv(
        "video.csv",
        ["Period", "Viewer minutes"],
        bucket(videoDaily, now, days).map((p) => [p.label, p.value]),
      );
    else
      csv(
        "courses.csv",
        ["Course", "Tutor", "Students", "Rating"],
        published.map((c) => [c.title, c.tutor, c.students, c.rating]),
      );
  };

  return (
    <Guard perm="analytics">
      <PageHead
        title="Analytics"
        note="How the platform is doing"
        action={
          <Button variant="ghost" onClick={exportTab}>
            Export CSV
          </Button>
        }
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div>
          <p className="mb-1.5 text-sm font-semibold">Date range</p>
          <Segmented
            label="Date range"
            options={RANGES}
            value={range}
            onChange={setRange}
          />
        </div>
        <SelectField
          label="Course"
          className="sm:w-72"
          options={["All courses", ...published.map((c) => c.title)]}
          value={courseF}
          onChange={(e) => setCourseF(e.target.value)}
        />
      </div>
      <PillTabs
        tabs={A_TABS}
        value={tab}
        onChange={setTab}
        label="Analytics sections"
        className="mb-4"
      />
      {!now ? (
        <div className="skeleton h-80 rounded-card" />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-4 lg:grid-cols-12"
          >
            {tab === "Funnel" && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:col-span-4 lg:grid-cols-1">
                  <StatTile
                    label="Visit to paid"
                    value={Math.round((paid / funnel[0].value) * 1000) / 10}
                    sub="% of visitors"
                    tone="peach"
                  />
                  <StatTile
                    label="Checkout to paid"
                    value={Math.round((paid / funnel[2].value) * 100)}
                    sub="% complete payment"
                    tone="violet"
                  />
                </div>
                <Panel className="lg:col-span-8">
                  <h2 className="mb-4 text-lg font-extrabold">
                    Funnel, last {range}
                  </h2>
                  <HBars
                    data={funnel}
                    format={(v) => v.toLocaleString("en-IN")}
                    note={(d, i) =>
                      i
                        ? `${Math.round((d.value / funnel[i - 1].value) * 100)}% of previous`
                        : undefined
                    }
                  />
                  <TableView
                    title="Funnel"
                    data={funnel}
                    format={(v) => v.toLocaleString("en-IN")}
                  />
                </Panel>
              </>
            )}
            {tab === "Revenue" && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:col-span-12 lg:grid-cols-3">
                  <StatTile
                    label="Revenue"
                    value={sumLast(rev, days)}
                    money
                    tone="dark"
                  />
                  <StatTile label="Enrollments" value={paid} />
                  <StatTile
                    label="Average order"
                    value={paid ? Math.round(sumLast(rev, days) / paid) : 0}
                    money
                  />
                </div>
                <Panel className="lg:col-span-12">
                  <h2 className="mb-4 text-lg font-extrabold">Revenue</h2>
                  <BarChart
                    title={`Revenue, last ${range}`}
                    data={bucket(rev, now, days)}
                    format={compact}
                    tone="peach"
                    height={220}
                  />
                </Panel>
              </>
            )}
            {tab === "Attendance" && (
              <>
                <Panel className="lg:col-span-7">
                  <h2 className="mb-4 text-lg font-extrabold">
                    Weekly attendance
                  </h2>
                  <BarChart
                    title="Share of enrolled students present, by week"
                    data={attendanceWeekly
                      .slice(-Math.max(2, Math.round(days / 7)))
                      .map((v, i, a) => ({
                        label:
                          i === a.length - 1
                            ? "This week"
                            : `${a.length - 1 - i}w ago`,
                        value: v,
                      }))}
                    format={(v) => `${v}%`}
                  />
                  <p className="mt-2 text-xs text-muted">
                    Present means 60% or more of a class watched.
                  </p>
                </Panel>
                <Panel className="overflow-x-auto lg:col-span-5">
                  <h2 className="mb-3 text-lg font-extrabold">
                    Still active after joining
                  </h2>
                  <Cohorts />
                </Panel>
              </>
            )}
            {tab === "Courses and tutors" && (
              <>
                <div className="lg:col-span-7">
                  <DataTable
                    caption="Courses"
                    rows={published
                      .slice()
                      .sort((a, b) => b.students - a.students)}
                    rowKey={(c) => c.id}
                    cols={[
                      {
                        key: "t",
                        label: "Course",
                        cell: (c) => <b>{c.title}</b>,
                      },
                      {
                        key: "s",
                        label: "Students",
                        cell: (c) => c.students.toLocaleString("en-IN"),
                      },
                      {
                        key: "r",
                        label: "Rating",
                        cell: (c) => `★ ${c.rating}`,
                      },
                      {
                        key: "a",
                        label: "Attendance",
                        cell: (c) => `${68 + (c.students % 23)}%`,
                      },
                    ]}
                  />
                </div>
                <Panel className="lg:col-span-5">
                  <h2 className="mb-3 text-lg font-extrabold">
                    Tutors by rating
                  </h2>
                  <HBars
                    data={adminTutors
                      .slice()
                      .sort((a, b) => b.rating - a.rating)
                      .map((t) => ({ label: t.name, value: t.rating }))}
                    format={(v) => `★ ${v}`}
                    note={(d) =>
                      `${adminTutors.find((t) => t.name === d.label)?.missed ?? 0} missed`
                    }
                  />
                </Panel>
              </>
            )}
            {tab === "AI usage" && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:col-span-12 lg:grid-cols-3">
                  <StatTile
                    label="Questions asked"
                    value={Math.round(sumLast(aiDaily, days) * share)}
                    tone="violet"
                  />
                  <StatTile
                    label="Cost"
                    value={Math.round(
                      sumLast(aiDaily, days) * share * AI_COST_PAISE,
                    )}
                    money
                  />
                  <StatTile
                    label="Hit the daily limit"
                    value={Math.round(37 * share * (days / 30))}
                    sub="students"
                    tone="butter"
                  />
                </div>
                <Panel className="lg:col-span-12">
                  <h2 className="mb-4 text-lg font-extrabold">
                    Questions per day
                  </h2>
                  <BarChart
                    title={`AI questions, last ${range}`}
                    data={bucket(scale(aiDaily), now, days)}
                    format={(v) => v.toLocaleString("en-IN")}
                    height={200}
                  />
                </Panel>
              </>
            )}
            {tab === "Video" && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:col-span-12 lg:grid-cols-3">
                  <StatTile
                    label="Viewer minutes"
                    value={Math.round(sumLast(videoDaily, days) * share)}
                    tone="dark"
                  />
                  <StatTile
                    label="Live streaming cost"
                    value={Math.round(
                      (sumLast(videoDaily, days) * share * LIVE_COST_PER_K) /
                        1000,
                    )}
                    money
                  />
                  <StatTile
                    label="Replay storage"
                    value={Math.round(620 * (days / 30))}
                    sub="GB stored"
                  />
                </div>
                <Panel className="lg:col-span-12">
                  <h2 className="mb-4 text-lg font-extrabold">
                    Viewer minutes
                  </h2>
                  <BarChart
                    title={`Viewer minutes, last ${range}`}
                    data={bucket(scale(videoDaily), now, days)}
                    format={(v) =>
                      v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                    }
                    tone="peach"
                    height={200}
                  />
                </Panel>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </Guard>
  );
}

/* Retention by signup month: one hue, darker = more retained, value printed in every cell */
function Cohorts() {
  const rows = [
    ["Sep", [100, 82, 71, 64]],
    ["Oct", [100, 85, 74, 66]],
    ["Nov", [100, 88, 77]],
    ["Dec", [100, 91]],
  ] as const;
  const shade = (v: number) =>
    v >= 90
      ? "bg-violet-deep text-white"
      : v >= 80
        ? "bg-violet-deep text-white"
        : v >= 70
          ? "bg-violet/60"
          : "bg-violet-soft";
  return (
    <table className="w-full min-w-[300px] border-separate border-spacing-1 text-center text-sm">
      <caption className="sr-only">
        Percent of students still active, by month after joining
      </caption>
      <thead>
        <tr className="text-xs text-muted">
          <th scope="col" className="text-left">
            Joined
          </th>
          {["Month 0", "1", "2", "3"].map((m) => (
            <th key={m} scope="col">
              {m}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([m, vals]) => (
          <tr key={m}>
            <th scope="row" className="text-left font-semibold">
              {m}
            </th>
            {[0, 1, 2, 3].map((i) => (
              <td
                key={i}
                className={`h-11 rounded-lg font-bold ${vals[i] !== undefined ? shade(vals[i]) : "bg-ink/5 text-muted"}`}
              >
                {vals[i] !== undefined ? `${vals[i]}%` : "—"}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ═════════ AD-19 Settings ═════════ */
const SECTIONS = [
  "General",
  "Payments",
  "Policies",
  "Certificates",
  "Recordings",
  "AI limits",
  "Features",
  "Templates",
  "Maintenance",
] as const;
type Section = (typeof SECTIONS)[number];
const SENSITIVE: Section[] = [
  "Payments",
  "Policies",
  "AI limits",
  "Features",
  "Maintenance",
];
const FLAG_LABEL: Record<string, string> = {
  aiDoubts: "AI doubt solver",
  mockInterview: "AI mock interview",
  resumeReview: "AI resume review",
  referrals: "Refer and earn",
  liveKit: "Small-group video (beta)",
};

export function AdminSettings() {
  const toast = useToast();
  const { log } = useAudit();
  const [saved, setSaved, ready] = useStored<PlatformSettings>(
    "admin-settings",
    settingsSeed,
  );
  const [draft, setDraft] = useState<PlatformSettings | null>(null);
  const [sec, setSec] = useState<Section>("General");
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<Record<string, string>>({});
  const v = draft ?? saved;
  const dirty = !!draft && JSON.stringify(draft) !== JSON.stringify(saved);
  const set = <K extends keyof PlatformSettings>(
    k: K,
    val: PlatformSettings[K],
  ) => (setDraft({ ...v, [k]: val }), setErr((e) => ({ ...e, [k]: "" })));
  const num = (
    k: keyof PlatformSettings,
    label: string,
    min: number,
    max: number,
    hint?: string,
  ) => (
    <Field
      label={label}
      type="number"
      min={min}
      max={max}
      value={String(v[k])}
      onChange={(e) => set(k, Number(e.target.value) as never)}
      error={err[k]}
      hint={hint}
    />
  );

  const validate = () => {
    const e: Record<string, string> = {};
    const range = (k: keyof PlatformSettings, min: number, max: number) => {
      const n = v[k] as number;
      if (!(n >= min && n <= max)) e[k] = `Use ${min} to ${max}`;
    };
    if (v.name.trim().length < 2) e.name = "Add the product name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.supportEmail))
      e.supportEmail = "Enter a valid email";
    if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v.gstin))
      e.gstin = "GSTIN is 15 characters, like 29ABCDE1234F1Z5";
    range("commission", 0, 50);
    range("refundDays", 0, 30);
    range("refundClasses", 0, 10);
    range("attendancePct", 30, 100);
    range("certMinAttendance", 0, 100);
    range("certMinAssignments", 0, 100);
    range("retentionDays", 30, 1095);
    range("aiDailyLimit", 0, 200);
    range("aiMonthlyBudget", 0, 1_000_000);
    if (
      v.maintenance &&
      v.maintenanceUntil &&
      new Date(v.maintenanceUntil).getTime() <= Date.now()
    )
      e.maintenanceUntil = "Pick a time in the future";
    if ((v.maintenanceNote ?? "").length > 200)
      e.maintenanceNote = "Keep it under 200 characters";
    setErr(e);
    return !Object.keys(e).length;
  };
  const commit = () => {
    if (!draft) return;
    const changed = (Object.keys(draft) as (keyof PlatformSettings)[]).filter(
      (k) => JSON.stringify(draft[k]) !== JSON.stringify(saved[k]),
    );
    changed.forEach((k) =>
      log({
        action: "Changed setting",
        target: String(k),
        before: JSON.stringify(saved[k]),
        after: JSON.stringify(draft[k]),
      }),
    );
    setSaved(draft);
    setDraft(null);
    toast({
      tone: "success",
      text: `${changed.length} setting${changed.length === 1 ? "" : "s"} saved`,
    });
  };
  const save = () => {
    if (!validate())
      return toast({ tone: "error", text: "Some values need a look" });
    const keys = (Object.keys(v) as (keyof PlatformSettings)[]).filter(
      (k) => JSON.stringify(v[k]) !== JSON.stringify(saved[k]),
    );
    const sensitive = keys.some(
      (k) =>
        ![
          "name",
          "supportEmail",
          "supportPhone",
          "certMinAttendance",
          "certMinAssignments",
          "retentionDays",
        ].includes(k),
    );
    if (sensitive) setConfirm(true);
    else commit();
  };

  const body: Record<Section, ReactNode> = {
    General: (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Product name"
          value={v.name}
          onChange={(e) => set("name", e.target.value)}
          error={err.name}
        />
        <Field
          label="Support email"
          type="email"
          value={v.supportEmail}
          onChange={(e) => set("supportEmail", e.target.value)}
          error={err.supportEmail}
        />
        <Field
          label="Support phone"
          type="tel"
          value={v.supportPhone}
          onChange={(e) => set("supportPhone", e.target.value)}
        />
        <div>
          <p className="mb-1.5 text-sm font-semibold">Logo</p>
          <p className="flex min-h-12 items-center gap-3 rounded-2xl bg-white px-4 text-sm text-muted">
            <BrandMark className="h-7 w-7 shrink-0" />
            Changing it here arrives with file storage (R2).
          </p>
        </div>
      </div>
    ),
    Payments: (
      <div className="space-y-4">
        <ul className="space-y-2">
          {PROVIDERS.map((p) => (
            <li
              key={p.name}
              className="flex items-center gap-3 rounded-2xl bg-white p-3"
            >
              <span
                className={`grid h-6 w-6 place-items-center rounded-full text-white ${p.status === "connected" ? "bg-success" : "bg-warning"}`}
                aria-hidden
              >
                {p.status === "connected" ? (
                  <CheckIcon width={12} height={12} strokeWidth={3} />
                ) : (
                  "!"
                )}
              </span>
              <span className="min-w-0 flex-1">
                <b className="block">{p.name}</b>
                <span className="text-sm text-muted">{p.note}</span>
              </span>
              <Chip tone={p.status === "connected" ? "mint" : "butter"}>
                {p.status === "connected" ? "Connected" : "Check"}
              </Chip>
            </li>
          ))}
        </ul>
        <p className="flex items-center gap-2 text-xs text-muted">
          <LockIcon width={13} height={13} /> Keys live in the server
          environment. They are never shown or edited here.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Legal name (on invoices)"
            value={v.legalName}
            onChange={(e) => set("legalName", e.target.value)}
          />
          <Field
            label="GSTIN"
            value={v.gstin}
            onChange={(e) => set("gstin", e.target.value.toUpperCase())}
            error={err.gstin}
          />
          {num(
            "commission",
            "Default commission (%)",
            0,
            50,
            "New tutors get this. Change per tutor in Tutors.",
          )}
        </div>
      </div>
    ),
    Policies: (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {num("refundDays", "Refund window (days from batch start)", 0, 30)}
        {num(
          "refundClasses",
          "Refund only if fewer classes attended than",
          0,
          10,
        )}
        {num(
          "attendancePct",
          "Present when this % of a class is watched",
          30,
          100,
        )}
        <p className="rounded-2xl bg-butter/40 p-3 text-sm sm:col-span-2">
          Changing the refund rules does not update the public Refund policy
          page. Edit it in Content too.
        </p>
      </div>
    ),
    Certificates: (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {num("certMinAttendance", "Minimum attendance (%)", 0, 100)}
        {num("certMinAssignments", "Minimum assignments done (%)", 0, 100)}
      </div>
    ),
    Recordings: (
      <div className="max-w-sm">
        {num(
          "retentionDays",
          "Keep replays for (days)",
          30,
          1095,
          "Students lose access after this. Storage is billed monthly.",
        )}
      </div>
    ),
    "AI limits": (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {num("aiDailyLimit", "Questions per student per day", 0, 200)}
        {num(
          "aiMonthlyBudget",
          "Monthly budget (₹)",
          0,
          1_000_000,
          "AI features pause for everyone when this is reached",
        )}
      </div>
    ),
    Features: (
      <ul className="space-y-2">
        {Object.entries(v.flags).map(([k, on]) => (
          <li
            key={k}
            className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3"
          >
            <span className="font-semibold">{FLAG_LABEL[k] ?? k}</span>
            <Toggle
              on={on}
              label={FLAG_LABEL[k] ?? k}
              onChange={() => set("flags", { ...v.flags, [k]: !on })}
            />
          </li>
        ))}
      </ul>
    ),
    Templates: <Templates />,
    Maintenance: (
      <div className="space-y-3">
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl p-4 ${v.maintenance ? "bg-danger/10" : "bg-white"}`}
        >
          <span>
            <b className="block">Maintenance mode</b>
            <span className="text-sm text-muted">
              Students and tutors see a “Back soon” page. Live classes in
              progress keep running. Staff can still log in.
            </span>
          </span>
          <Toggle
            on={v.maintenance}
            label="Maintenance mode"
            onChange={() => set("maintenance", !v.maintenance)}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            label="Expected back by"
            type="datetime-local"
            value={v.maintenanceUntil ?? ""}
            onChange={(e) => set("maintenanceUntil", e.target.value)}
            error={err.maintenanceUntil}
            hint="Shown with a countdown. Leave empty for “very soon”."
          />
          <Field
            label="Message (optional)"
            maxLength={200}
            value={v.maintenanceNote ?? ""}
            onChange={(e) => set("maintenanceNote", e.target.value)}
            error={err.maintenanceNote}
            placeholder="We are upgrading the classroom"
          />
        </div>
        <a
          href="/maintenance"
          target="_blank"
          rel="noopener"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-violet-deep underline-offset-2 hover:underline"
        >
          Preview the page students see <ExternalIcon width={14} height={14} />
        </a>
        <p className="text-xs text-muted">The preview shows saved values.</p>
      </div>
    ),
  };

  return (
    <Guard perm="settings">
      <PageHead title="Settings" note="Platform-wide rules" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start">
        <nav
          aria-label="Settings sections"
          className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible"
        >
          {SECTIONS.map((s) => (
            <button
              key={s}
              onClick={() => setSec(s)}
              aria-current={sec === s}
              className={`relative flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-pill px-4 text-sm font-semibold ${sec === s ? "text-white" : "bg-white/70 hover:bg-white lg:bg-transparent"}`}
            >
              {sec === s && (
                <motion.span
                  layoutId="set-sel"
                  className="absolute inset-0 rounded-pill bg-ink"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative">{s}</span>
              {SENSITIVE.includes(s) && (
                <LockIcon
                  width={12}
                  height={12}
                  className="relative opacity-60"
                  aria-label="needs password"
                />
              )}
            </button>
          ))}
        </nav>
        <Panel className="min-w-0" aria-label={sec}>
          {!ready ? (
            <div className="skeleton h-60 rounded-2xl" />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={sec}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                <h2 className="mb-4 text-lg font-extrabold">{sec}</h2>
                {body[sec]}
              </motion.div>
            </AnimatePresence>
          )}
          {sec !== "Templates" && (
            <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
              <Button disabled={!dirty} onClick={save}>
                Save changes
              </Button>
              <Button
                variant="ghost"
                disabled={!dirty}
                onClick={() => (setDraft(null), setErr({}))}
              >
                Discard
              </Button>
              {dirty && (
                <span className="self-center text-sm text-muted">
                  Unsaved changes
                </span>
              )}
            </div>
          )}
        </Panel>
      </div>
      <Confirm
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Confirm sensitive change"
        body="These settings affect money, access or every user. Every change is written to the audit log."
        confirmLabel="Save"
        password
        onConfirm={commit}
      />
    </Guard>
  );
}

function Templates() {
  const toast = useToast();
  const { log } = useAudit();
  const [id, setId] = useState(MESSAGES[0].id);
  const [store, setStore] = useStored<
    Record<string, { subject: string; body: string }>
  >("admin-messages", {});
  const [draft, setDraft] = useState<{ subject: string; body: string } | null>(
    null,
  );
  const [view, setView] = useState<"Edit" | "Preview">("Edit");
  const m = MESSAGES.find((x) => x.id === id)!;
  const saved = store[id] ?? { subject: m.subject, body: m.body };
  const v = draft ?? saved;
  const vars = { ...SAMPLE, product: BRAND };
  const pick = (next: string) => (setId(next), setDraft(null), setView("Edit"));
  const save = () => {
    if (!v.subject.trim() || !v.body.trim())
      return toast({
        tone: "error",
        text: "Subject and message cannot be empty",
      });
    setStore({ ...store, [id]: v });
    log({ action: "Edited message template", target: m.name });
    setDraft(null);
    toast({ tone: "success", text: "Template saved" });
  };
  const reset = () => {
    const rest = { ...store };
    delete rest[id];
    setStore(rest);
    setDraft(null);
    log({ action: "Reset message template", target: m.name });
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[240px_minmax(0,1fr)]">
      <div className="xl:hidden">
        <SelectField
          label="Message"
          options={MESSAGES.map((x) => x.name)}
          value={m.name}
          onChange={(e) =>
            pick(MESSAGES.find((x) => x.name === e.target.value)!.id)
          }
        />
      </div>
      <ul className="hidden space-y-1 xl:block" aria-label="Messages">
        {MESSAGES.map((x) => (
          <li key={x.id}>
            <button
              onClick={() => pick(x.id)}
              aria-current={x.id === id}
              className={`w-full rounded-2xl px-3 py-2 text-left text-sm transition-colors ${x.id === id ? "bg-ink text-white" : "hover:bg-white"}`}
            >
              <span className="block font-semibold">{x.name}</span>
              <span
                className={`block text-xs ${x.id === id ? "text-white/70" : "text-muted"}`}
              >
                {x.when}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm text-muted">
            Sent {m.when.toLowerCase()} by
          </span>
          {m.channels.map((c) => (
            <Chip
              key={c}
              tone={
                c === "Email" ? "violet" : c === "WhatsApp" ? "mint" : "butter"
              }
            >
              {c}
            </Chip>
          ))}
          {store[id] && (
            <span className="ml-auto text-xs font-bold text-brand-deep">
              Edited
            </span>
          )}
        </div>
        <div className="max-w-60">
          <Segmented
            options={["Edit", "Preview"] as const}
            value={view}
            onChange={setView}
            label="Template view"
          />
        </div>
        {view === "Edit" ? (
          <div className="space-y-3">
            <Field
              label="Email subject"
              value={v.subject}
              onChange={(e) => setDraft({ ...v, subject: e.target.value })}
            />
            <TextArea
              label="Message"
              rows={6}
              value={v.body}
              onChange={(e) => setDraft({ ...v, body: e.target.value })}
              hint="The first line is also the in-app text. Placeholders: {first_name}, {product}, {course}, {class_title}, {class_time}, {amount}"
            />
          </div>
        ) : (
          <div className="space-y-3">
            {m.channels.includes("Email") && (
              <div className="overflow-hidden rounded-2xl border-[1.5px] border-line bg-white">
                <p className="border-b border-line px-4 py-2 text-sm">
                  <span className="text-muted">Subject: </span>
                  <b>{fill(v.subject, vars)}</b>
                </p>
                <p className="whitespace-pre-line px-4 py-3 text-sm">
                  {fill(v.body, vars)}
                </p>
              </div>
            )}
            {m.channels.includes("In-app") && (
              <div className="flex items-start gap-3 rounded-2xl bg-white p-3">
                <span
                  className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-brand"
                  aria-hidden
                />
                <span className="text-sm">
                  <b className="block">{fill(v.subject, vars)}</b>
                  <span className="text-muted">
                    {fill(v.body.split("\n")[0], vars)}
                  </span>
                </span>
              </div>
            )}
          </div>
        )}
        {m.wa && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3">
            <span className="text-sm">
              WhatsApp template{" "}
              <span className="font-mono font-bold">{m.wa}</span>
            </span>
            <Chip tone={m.wa === "class_changed_v1" ? "butter" : "mint"}>
              {m.wa === "class_changed_v1"
                ? "Waiting for approval"
                : "Approved"}
            </Chip>
            <p className="w-full text-xs text-muted">
              WhatsApp wording is approved by the provider first, so it is
              edited in the provider&apos;s console.
            </p>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button disabled={!draft} onClick={save}>
            Save template
          </Button>
          {draft && (
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Discard
            </Button>
          )}
          {store[id] && !draft && (
            <Button variant="ghost" onClick={reset}>
              Reset to default
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═════════ AD-20 Audit log ═════════ */
export function AuditLog() {
  const { entries } = useAudit();
  const when = useAgo();
  const [q, setQ] = useState("");
  const [who, setWho] = useState("Anyone");
  const [range, setRange] = useState("All time");
  const mins =
    {
      "Last 24 hours": 1440,
      "Last 7 days": 10_080,
      "Last 30 days": 43_200,
      "All time": Infinity,
    }[range] ?? Infinity;
  const now = useNow(60_000);
  const age = (e: LiveEntry) =>
    e.at ? (now ? (now - e.at) / 60_000 : 0) : e.minsAgo;
  const rows = entries
    .filter((e) => who === "Anyone" || e.who === who)
    .filter((e) => age(e) <= mins)
    .filter(
      (e) =>
        !q ||
        `${e.action} ${e.target} ${e.before ?? ""} ${e.after ?? ""}`
          .toLowerCase()
          .includes(q.toLowerCase()),
    );
  return (
    <Guard perm="audit">
      <PageHead
        title="Audit log"
        note={
          <span className="inline-flex items-center gap-1.5">
            <LockIcon width={13} height={13} /> Read only. Entries cannot be
            edited or deleted.
          </span>
        }
        action={
          <Button
            variant="ghost"
            onClick={() =>
              csv(
                "audit-log.csv",
                ["When", "Who", "Action", "Target", "Before", "After", "IP"],
                rows.map((e) => [
                  when(e),
                  e.who,
                  e.action,
                  e.target,
                  e.before ?? "",
                  e.after ?? "",
                  e.ip,
                ]),
              )
            }
          >
            Export CSV
          </Button>
        }
      />
      <Toolbar>
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="Search action, target or value"
          label="Search the audit log"
        />
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <SelectField
            label="Who"
            options={["Anyone", ...new Set(entries.map((e) => e.who))]}
            value={who}
            onChange={(e) => setWho(e.target.value)}
          />
          <SelectField
            label="When"
            options={[
              "Last 24 hours",
              "Last 7 days",
              "Last 30 days",
              "All time",
            ]}
            value={range}
            onChange={(e) => setRange(e.target.value)}
          />
        </div>
      </Toolbar>
      {rows.length ? (
        <DataTable
          caption="Audit log"
          rows={rows}
          rowKey={(e) => e.id}
          cols={[
            {
              key: "a",
              label: "Action",
              cell: (e) => <span className="font-bold">{e.action}</span>,
            },
            {
              key: "t",
              label: "Target",
              cell: (e) => <span className="break-words">{e.target}</span>,
            },
            {
              key: "c",
              label: "Change",
              cell: (e) =>
                e.before || e.after ? (
                  <span className="text-sm">
                    {e.before && (
                      <span className="text-muted line-through decoration-danger/50">
                        {e.before}
                      </span>
                    )}
                    {e.before && e.after && " → "}
                    {e.after && (
                      <span className="font-semibold">{e.after}</span>
                    )}
                  </span>
                ) : (
                  <span className="text-muted">—</span>
                ),
            },
            { key: "w", label: "Who", cell: (e) => e.who },
            {
              key: "ip",
              label: "IP",
              cell: (e) => <span className="font-mono text-xs">{e.ip}</span>,
              hideMobile: true,
            },
            { key: "at", label: "When", cell: (e) => when(e) },
          ]}
        />
      ) : (
        <EmptyState title="No entries" body="Nothing matches these filters." />
      )}
    </Guard>
  );
}
