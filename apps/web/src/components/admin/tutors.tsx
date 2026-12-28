"use client";

/* AD-04 Tutor applications and AD-05 Tutors */

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { useState } from "react";
import { adminTutors, applications, DEFAULT_COMMISSION, type Application, type AppStatus, type ATutor } from "@/lib/admin";
import { rupees } from "@/lib/site";
import { ExternalIcon, FileIcon, PlayIcon, StarIcon } from "../icons";
import { Button, Dialog, EmptyState, Field, TextArea, useToast } from "../kit";
import { Chip, PageHead, Panel, PillTabs } from "../student/kit";
import { Avatar } from "../ui";
import { ago, Confirm, csv, DataTable, Guard, StatusChip, useAudit, usePatches } from "./kit";
import { Glass } from "../glass";

const APP_CHIP: Record<AppStatus, ["brand" | "violet" | "butter" | "mint" | "danger", string]> = { new: ["brand", "New"], review: ["violet", "In review"], info: ["butter", "Needs info"], approved: ["mint", "Approved"], rejected: ["danger", "Rejected"] };
const APP_TABS = ["New", "In review", "Needs info", "Approved", "Rejected", "All"] as const;
const TAB_STATUS: Record<(typeof APP_TABS)[number], AppStatus | null> = { New: "new", "In review": "review", "Needs info": "info", Approved: "approved", Rejected: "rejected", All: null };
type App = Application & { demoAt?: string; reason?: string };

/* ═════════ AD-04 ═════════ */
export function TutorApplications() {
  const params = useSearchParams();
  const { list, patch } = usePatches<App>("admin-apps", applications);
  const pre = params.get("id");
  const [tab, setTab] = useState<(typeof APP_TABS)[number]>(() => {
    const s = applications.find((a) => a.id === pre)?.status;
    return (Object.keys(TAB_STATUS) as (typeof APP_TABS)[number][]).find((k) => TAB_STATUS[k] === s) ?? "New";
  });
  const [openId, setOpenId] = useState<string | null>(pre);
  const shown = list.filter((a) => !TAB_STATUS[tab] || a.status === TAB_STATUS[tab]).sort((a, b) => a.daysAgo - b.daysAgo);
  const counts = Object.fromEntries(APP_TABS.map((t) => [t, list.filter((a) => !TAB_STATUS[t] || a.status === TAB_STATUS[t]).length])) as Record<(typeof APP_TABS)[number], number>;
  const open = list.find((a) => a.id === openId);

  return (
    <Guard perm="applications">
      <PageHead title="Tutor applications" note={`${counts.New} new · ${counts["In review"]} in review`} />
      <PillTabs tabs={APP_TABS} value={tab} onChange={(t) => (setTab(t), setOpenId(null))} counts={counts} label="Application status" className="mb-4" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start">
        <div className={open ? "hidden lg:block" : ""}>
          {shown.length ? (
            <ul className="space-y-2.5">
              {shown.map((a, i) => (
                <motion.li key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <button onClick={() => setOpenId(a.id)} aria-current={a.id === openId} className={`wob relative flex w-full items-center gap-3 rounded-[24px] p-4 text-left ${a.id === openId ? "[--rim:var(--color-ink)]" : ""}`}>
                    <Glass most={24} />
                    <Avatar seed={a.seed} size={44} ring={false} />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate">{a.name}</b>
                      <span className="block truncate text-sm text-muted">{a.subjects.join(", ")} · {a.years} yrs</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <StatusChip s={a.status} map={APP_CHIP} />
                      <span className="text-xs text-muted">{ago(a.daysAgo * 24)}</span>
                    </span>
                  </button>
                </motion.li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Queue is clear" body="No applications with this status." />
          )}
        </div>
        {open ? (
          <AppDetail key={open.id} a={open} onBack={() => setOpenId(null)} onPatch={(p) => patch(open.id, p)} />
        ) : (
          <div className="hidden min-h-80 place-items-center rounded-card border-[1.5px] border-dashed border-line text-sm text-muted lg:grid">Pick an application</div>
        )}
      </div>
    </Guard>
  );
}

function Score({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-sm font-semibold">{label}</span>
      <span className="flex" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <motion.button key={n} whileTap={{ scale: 0.8 }} role="radio" aria-checked={value === n} aria-label={`${n} of 5`} onClick={() => onChange(n)} className={`grid h-10 w-9 place-items-center ${n <= value ? "text-butter" : "text-ink/15"}`}>
            <StarIcon width={20} height={20} />
          </motion.button>
        ))}
      </span>
    </div>
  );
}

function AppDetail({ a, onBack, onPatch }: { a: App; onBack: () => void; onPatch: (p: Partial<App>) => void }) {
  const toast = useToast();
  const { log } = useAudit();
  const [dialog, setDialog] = useState<"approve" | "reject" | "info" | "demo" | null>(null);
  const [msg, setMsg] = useState("");
  const [demoAt, setDemoAt] = useState("");
  const [demoErr, setDemoErr] = useState("");
  const [note, setNote] = useState("");
  const scores = a.scores ?? { clarity: 0, depth: 0, delivery: 0 };
  const avg = (scores.clarity + scores.depth + scores.delivery) / 3;
  const decided = a.status === "approved" || a.status === "rejected";
  const setStatus = (status: AppStatus, action: string, after?: string) => {
    onPatch({ status });
    log({ action, target: a.name, before: APP_CHIP[a.status][1], after: after ?? APP_CHIP[status][1] });
  };

  return (
    <Panel className="min-w-0 space-y-5" aria-label={`Application from ${a.name}`}>
      <button onClick={onBack} className="min-h-11 text-sm font-bold text-muted lg:hidden">
        ← All applications
      </button>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar seed={a.seed} size={64} />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-extrabold">{a.name}</h2>
          <p className="text-sm text-muted">{a.headline}</p>
          <p className="truncate text-sm text-muted">{a.email}</p>
        </div>
        <StatusChip s={a.status} map={APP_CHIP} />
      </div>
      {a.demoAt && <p className="rounded-2xl bg-violet-soft p-3 text-sm font-semibold">Demo class booked for {a.demoAt.replace("T", " at ")}</p>}
      {a.reason && <p className="rounded-2xl bg-danger/10 p-3 text-sm">Rejected: {a.reason}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Experience · {a.years} years</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {a.experience.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Wants to teach</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {a.subjects.map((s) => (
              <Chip key={s} tone="violet">
                {s}
              </Chip>
            ))}
          </div>
          <p className="mt-3 text-xs font-bold uppercase tracking-wider text-muted">Sample topic</p>
          <p className="text-sm font-semibold">{a.sampleTopic}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {a.demoUrl ? (
          <a href={a.demoUrl} target="_blank" rel="noreferrer" className="group relative grid aspect-video place-items-center overflow-hidden rounded-2xl bg-ink text-white">
            <motion.span whileHover={{ scale: 1.1 }} className="grid h-14 w-14 place-items-center rounded-full bg-white text-ink">
              <PlayIcon width={22} height={22} />
            </motion.span>
            <span className="absolute bottom-2 left-3 text-xs text-white/70">Demo video · opens in a new tab</span>
          </a>
        ) : (
          <div className="grid aspect-video place-items-center rounded-2xl border-[1.5px] border-dashed border-line text-sm text-muted">No demo video yet</div>
        )}
        <div className="flex flex-col gap-2">
          <button onClick={() => toast({ tone: "success", text: "In the live app this opens a 5-minute signed link to the file" })} className="flex min-h-12 items-center gap-3 rounded-2xl bg-white px-4 text-left text-sm font-semibold hover:bg-app">
            <FileIcon width={18} height={18} /> <span className="min-w-0 flex-1 truncate">{a.resume}</span>
          </button>
          {a.linkedin && (
            <a href={a.linkedin} target="_blank" rel="noreferrer" className="flex min-h-12 items-center gap-3 rounded-2xl bg-white px-4 text-sm font-semibold hover:bg-app">
              <ExternalIcon width={16} height={16} /> LinkedIn profile
            </a>
          )}
          <p className="text-xs text-muted">Applied {ago(a.daysAgo * 24)}</p>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="font-bold">Score</p>
          <b className="text-lg">{avg ? avg.toFixed(1) : "—"} / 5</b>
        </div>
        <Score label="Clarity" value={scores.clarity} onChange={(v) => onPatch({ scores: { ...scores, clarity: v } })} />
        <Score label="Subject depth" value={scores.depth} onChange={(v) => onPatch({ scores: { ...scores, depth: v } })} />
        <Score label="Delivery" value={scores.delivery} onChange={(v) => onPatch({ scores: { ...scores, delivery: v } })} />
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-muted">Internal notes</p>
        <ul className="mt-2 space-y-2">
          {a.notes.map((n, i) => (
            <li key={i} className="rounded-2xl bg-butter/30 p-3 text-sm">
              {n}
            </li>
          ))}
        </ul>
        <div className="mt-2 flex gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Add a note</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note for the team" className="h-12 w-full rounded-pill border-[1.5px] border-line bg-white px-4 text-sm outline-none focus:border-brand" />
          </label>
          <Button variant="dark" disabled={note.trim().length < 3} onClick={() => (onPatch({ notes: [...a.notes, note.trim()] }), setNote(""))}>
            Add
          </Button>
        </div>
      </div>

      {!decided && (
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <Button onClick={() => setDialog("approve")}>Approve</Button>
          <Button variant="ghost" onClick={() => setDialog("demo")}>
            Schedule demo
          </Button>
          <Button variant="ghost" onClick={() => setDialog("info")}>
            Ask for more info
          </Button>
          <Button variant="ghost" className="!text-danger" onClick={() => setDialog("reject")}>
            Reject
          </Button>
        </div>
      )}

      <Confirm
        open={dialog === "approve"}
        onClose={() => setDialog(null)}
        title={`Approve ${a.name}?`}
        body="This creates their tutor account and sends a welcome email with next steps. They can then create courses for review."
        confirmLabel="Approve tutor"
        onConfirm={() => {
          setStatus("approved", "Approved tutor application");
          toast({ tone: "success", text: "Approved. Welcome email sent." });
        }}
      />
      <Confirm
        open={dialog === "reject"}
        onClose={() => setDialog(null)}
        title="Reject this application?"
        confirmLabel="Reject"
        danger
        reason="Reason (sent to the applicant)"
        onConfirm={(why) => {
          onPatch({ reason: why });
          setStatus("rejected", "Rejected tutor application", `Rejected: ${why}`);
          toast({ tone: "success", text: "Applicant told by email" });
        }}
      />
      <Dialog open={dialog === "info"} onClose={() => setDialog(null)} title="Ask for more info">
        <TextArea label="What do you need?" rows={4} autoFocus value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Please share a 5-minute demo video on any topic." />
        <Button
          className="mt-4 w-full"
          disabled={msg.trim().length < 10}
          onClick={() => {
            setStatus("info", "Asked applicant for more info", msg.trim());
            setMsg("");
            setDialog(null);
            toast({ tone: "success", text: "Email sent" });
          }}
        >
          Send
        </Button>
      </Dialog>
      <Dialog open={dialog === "demo"} onClose={() => setDialog(null)} title="Schedule a demo class">
        <Field label="Date and time (IST)" type="datetime-local" autoFocus value={demoAt} onChange={(e) => (setDemoAt(e.target.value), setDemoErr(""))} error={demoErr} />
        <p className="mt-2 text-xs text-muted">They get a calendar invite and a private class link. 20 minutes, with you and one reviewer.</p>
        <Button
          className="mt-4 w-full"
          onClick={() => {
            if (!demoAt) return setDemoErr("Pick a date and time");
            onPatch({ demoAt, status: "review" });
            log({ action: "Scheduled demo class", target: a.name, after: demoAt.replace("T", " ") });
            setDialog(null);
            toast({ tone: "success", text: "Demo booked. Invite sent." });
          }}
        >
          Book demo
        </Button>
      </Dialog>
    </Panel>
  );
}

/* ═════════ AD-05 Tutors ═════════ */
type Tutor = ATutor & { id: string };
const T_CHIP: Record<ATutor["status"], ["mint" | "muted", string]> = { active: ["mint", "Active"], paused: ["muted", "Paused"] };

export function AdminTutors() {
  const toast = useToast();
  const { log } = useAudit();
  const { list, patch } = usePatches<Tutor>("admin-tutors", adminTutors.map((t) => ({ ...t, id: t.slug })));
  const [act, setAct] = useState<{ t: Tutor; kind: "commission" | "status" | "missed" } | null>(null);
  const [pct, setPct] = useState("");
  const [pctErr, setPctErr] = useState("");

  return (
    <Guard perm="tutors">
      <PageHead
        title="Tutors"
        note={`${list.filter((t) => t.status === "active").length} active · default commission ${DEFAULT_COMMISSION}%`}
        action={
          <Button variant="ghost" onClick={() => csv("tutors.csv", ["Name", "Rating", "Batches", "Students", "Earnings (INR)", "Commission %", "Status", "Missed classes"], list.map((t) => [t.name, t.rating, t.batches, t.students, Math.round(t.earningsPaise / 100), t.commission, t.status, t.missed]))}>
            Export CSV
          </Button>
        }
      />
      <DataTable
        caption="Tutors"
        rows={list}
        rowKey={(t) => t.id}
        cols={[
          {
            key: "n",
            label: "Tutor",
            cell: (t) => (
              <span className="flex items-center gap-3">
                <Avatar seed={t.seed} size={36} ring={false} />
                <span className="font-bold">{t.name}</span>
              </span>
            ),
          },
          { key: "r", label: "Rating", cell: (t) => `★ ${t.rating}` },
          { key: "b", label: "Batches", cell: (t) => t.batches },
          { key: "s", label: "Students", cell: (t) => t.students.toLocaleString("en-IN") },
          { key: "e", label: "Earnings", cell: (t) => rupees(t.earningsPaise) },
          {
            key: "c",
            label: "Commission",
            cell: (t) => (
              <button onClick={() => (setPct(String(t.commission)), setAct({ t, kind: "commission" }))} className="min-h-11 rounded-pill px-2 font-bold underline decoration-dotted underline-offset-4 hover:bg-ink/5" aria-label={`Change commission for ${t.name}, now ${t.commission}%`}>
                {t.commission}%{t.commission !== DEFAULT_COMMISSION && <span className="ml-1 text-xs font-normal text-muted">custom</span>}
              </button>
            ),
          },
          {
            key: "m",
            label: "Missed",
            cell: (t) =>
              t.missed ? (
                <button onClick={() => setAct({ t, kind: "missed" })} className="min-h-11 rounded-pill px-2 font-bold text-danger underline underline-offset-4">
                  {t.missed}
                </button>
              ) : (
                <span className="text-muted">0</span>
              ),
          },
          { key: "st", label: "Status", cell: (t) => <StatusChip s={t.status} map={T_CHIP} /> },
          {
            key: "a",
            label: "Actions",
            className: "text-right",
            cell: (t) => (
              <span className="flex flex-wrap justify-end gap-1">
                <Link href={`/tutors/${t.slug}`} target="_blank" className="inline-flex min-h-11 items-center rounded-pill px-3 text-sm font-bold hover:bg-ink/5">
                  Profile
                </Link>
                <button onClick={() => setAct({ t, kind: "status" })} className={`min-h-11 rounded-pill px-3 text-sm font-bold hover:bg-ink/5 ${t.status === "active" ? "text-danger" : "text-success"}`}>
                  {t.status === "active" ? "Pause" : "Reactivate"}
                </button>
              </span>
            ),
          },
        ]}
      />

      <Confirm
        open={act?.kind === "commission"}
        onClose={() => (setAct(null), setPctErr(""))}
        title={`Commission for ${act?.t.name}`}
        body="Applies to sales from now on. Past statements keep the old rate."
        confirmLabel="Save commission"
        password
        onConfirm={() => {
          if (!act) return;
          const n = Number(pct);
          if (!(pct !== "" && n >= 0 && n <= 50)) return (setPctErr("Use a number from 0 to 50"), false);
          patch(act.t.id, { commission: n });
          log({ action: "Changed commission", target: act.t.name, before: `${act.t.commission}%`, after: `${n}%` });
          toast({ tone: "success", text: "Commission updated" });
        }}
      >
        <Field label="Platform share (%)" type="number" min={0} max={50} className="mt-3" value={pct} onChange={(e) => (setPct(e.target.value), setPctErr(""))} error={pctErr} hint={`Default is ${DEFAULT_COMMISSION}%`} />
      </Confirm>
      <Confirm
        open={act?.kind === "status"}
        onClose={() => setAct(null)}
        title={act?.t.status === "active" ? `Pause ${act?.t.name}?` : `Reactivate ${act?.t.name}?`}
        body={act?.t.status === "active" ? "Their courses stay visible but new batches cannot be created and no new sales open. Running batches continue." : "They can create batches and sell again."}
        confirmLabel={act?.t.status === "active" ? "Pause tutor" : "Reactivate"}
        danger={act?.t.status === "active"}
        reason="Reason"
        onConfirm={(why) => {
          if (!act) return;
          const next = act.t.status === "active" ? "paused" : "active";
          patch(act.t.id, { status: next });
          log({ action: next === "paused" ? "Paused tutor" : "Reactivated tutor", target: act.t.name, before: act.t.status, after: `${next} (${why})` });
        }}
      />
      <Dialog open={act?.kind === "missed"} onClose={() => setAct(null)} title={`Missed classes: ${act?.t.name}`}>
        <ul className="space-y-2">
          {Array.from({ length: act?.t.missed ?? 0 }, (_, i) => (
            <li key={i} className="rounded-2xl bg-danger/10 p-3 text-sm">
              <b className="block">{["Started 25 min late", "Did not start, rescheduled", "Ended 40 min early"][i % 3]}</b>
              <span className="text-muted">{ago((i + 1) * 24 * 9)}</span>
            </li>
          ))}
        </ul>
      </Dialog>
    </Guard>
  );
}

