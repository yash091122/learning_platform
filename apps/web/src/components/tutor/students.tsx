"use client";

/* T-10 Students and attendance: table on desktop, cards on mobile; plus the attendance matrix (T-07 tab). */

import { Liquid } from "../liquid-glass";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { download } from "@/lib/checkout";
import { markFor, sessionsOf, studentsOf, type Mark, type TBatch, type TStudent } from "@/lib/tutor";
import { useStored } from "@/lib/use-now";
import { ChatIcon, FileIcon, UserIcon } from "../icons";
import { Button, Dialog, EmptyState, SelectField, TextArea, useToast } from "../kit";
import { Avatar } from "../ui";
import { Bar, Chip, Panel, PillTabs, SearchBox } from "../student/kit";
import { Glass } from "../glass";

const FILTERS = ["All", "Low attendance", "Inactive"] as const;
const LOW = 75;
const INACTIVE_DAYS = 7;
const lastSeen = (d: number) => (d === 0 ? "Today" : d === 1 ? "Yesterday" : `${d} days ago`);

export function StudentsTable({ b }: { b: TBatch }) {
  const toast = useToast();
  const all = studentsOf(b.id);
  const [q, setQ] = useState("");
  const [f, setF] = useState<(typeof FILTERS)[number]>("All");
  const [msg, setMsg] = useState<TStudent | "all" | null>(null);
  const [profile, setProfile] = useState<TStudent | null>(null);
  const shown = all
    .filter((s) => (f === "Low attendance" ? s.attendance < LOW : f === "Inactive" ? s.lastActive >= INACTIVE_DAYS : true))
    .filter((s) => `${s.name} ${s.college}`.toLowerCase().includes(q.trim().toLowerCase()));

  const csv = () => {
    const rows = [["Name", "College", "Attendance %", "Assignments done", "Last active", "Progress %"], ...shown.map((s) => [s.name, s.college, s.attendance, `${s.done}/${s.of}`, lastSeen(s.lastActive), s.progress])];
    download(`${b.name.replace(/\s+/g, "-").toLowerCase()}-students.csv`, rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n"), "text/csv");
    toast({ tone: "success", text: `Exported ${shown.length} students` });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Search name or college" label="Search students" />
        <Button variant="ghost" onClick={csv}>
          <FileIcon width={16} height={16} /> Export CSV
        </Button>
        <Button variant="dark" onClick={() => setMsg("all")}>
          <ChatIcon width={16} height={16} /> Message batch
        </Button>
      </div>
      <PillTabs
        tabs={FILTERS}
        value={f}
        onChange={setF}
        label="Filter students"
        counts={{ All: all.length, "Low attendance": all.filter((s) => s.attendance < LOW).length, Inactive: all.filter((s) => s.lastActive >= INACTIVE_DAYS).length }}
      />

      {shown.length ? (
        <>
          {/* desktop table */}
          <div className="wob relative hidden md:block">
            <Glass most={32} />
            <div className="overflow-hidden rounded-card">
              <table className="w-full text-left text-sm">
                <thead className="bg-ink/[0.03] text-xs uppercase tracking-wider text-muted">
                  <tr>
                    {["Student", "Attendance", "Assignments", "Last active", "Progress", ""].map((h) => (
                      <th key={h} scope="col" className="px-4 py-3 font-bold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  <AnimatePresence initial={false}>
                    {shown.map((s) => (
                      <motion.tr key={s.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="hover:bg-app/60">
                        <td className="px-4 py-3">
                          <button onClick={() => setProfile(s)} className="flex items-center gap-3 rounded-xl text-left">
                            <Avatar seed={s.seed} size={36} ring={false} />
                            <span>
                              <span className="block font-bold">{s.name}</span>
                              <span className="block text-xs text-muted">{s.college}</span>
                            </span>
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`font-extrabold ${s.attendance < LOW ? "text-danger" : ""}`}>{s.attendance}%</span>
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          {s.done}/{s.of}
                        </td>
                        <td className={`px-4 py-3 ${s.lastActive >= INACTIVE_DAYS ? "font-bold text-warning" : "text-muted"}`}>{lastSeen(s.lastActive)}</td>
                        <td className="w-40 px-4 py-3">
                          <Bar value={s.progress / 100} label={`${s.name} progress`} />
                        </td>
                        <td className="px-2 py-3 text-right">
                          <button onClick={() => setMsg(s)} aria-label={`Message ${s.name}`} className="grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5">
                            <ChatIcon width={16} height={16} />
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </div>
          {/* mobile cards */}
          <ul className="space-y-2 md:hidden">
            {shown.map((s) => (
              <li key={s.id}>
                <Panel as="article" className="!p-4">
                  <div className="flex items-center gap-3">
                    <Avatar seed={s.seed} size={40} ring={false} />
                    <button onClick={() => setProfile(s)} className="min-w-0 flex-1 text-left">
                      <span className="block truncate font-bold">{s.name}</span>
                      <span className="block truncate text-xs text-muted">{s.college}</span>
                    </button>
                    <button onClick={() => setMsg(s)} aria-label={`Message ${s.name}`} className="grid h-11 w-11 place-items-center rounded-full bg-ink/5"><Liquid clear />
                      <ChatIcon width={16} height={16} />
                    </button>
                  </div>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-xl bg-app py-2">
                      <dt className="text-muted">Attendance</dt>
                      <dd className={`text-base font-extrabold ${s.attendance < LOW ? "text-danger" : ""}`}>{s.attendance}%</dd>
                    </div>
                    <div className="rounded-xl bg-app py-2">
                      <dt className="text-muted">Assignments</dt>
                      <dd className="text-base font-extrabold">
                        {s.done}/{s.of}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-app py-2">
                      <dt className="text-muted">Last active</dt>
                      <dd className={`text-sm font-extrabold ${s.lastActive >= INACTIVE_DAYS ? "text-warning" : ""}`}>{lastSeen(s.lastActive)}</dd>
                    </div>
                  </dl>
                </Panel>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState title="No students match" body="Try another search or filter." action={<Button variant="ghost" onClick={() => (setQ(""), setF("All"))}>Clear filters</Button>} />
      )}

      <MessageDialog to={msg} batchName={b.name} count={all.length} onClose={() => setMsg(null)} />
      <Dialog open={!!profile} onClose={() => setProfile(null)} title="Student profile">
        {profile && (
          <div className="text-center">
            <Avatar seed={profile.seed} size={80} />
            <p className="mt-3 text-xl font-extrabold">{profile.name}</p>
            <p className="text-muted">{profile.college}</p>
            <dl className="mt-5 grid grid-cols-3 gap-2 text-sm">
              {[
                ["Attendance", `${profile.attendance}%`],
                ["Assignments", `${profile.done}/${profile.of}`],
                ["Progress", `${profile.progress}%`],
              ].map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-app py-3">
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="text-lg font-extrabold">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted">
              <UserIcon width={13} height={13} /> Contact details stay private. Message students from here.
            </p>
          </div>
        )}
      </Dialog>
    </div>
  );
}

function MessageDialog({ to, batchName, count, onClose }: { to: TStudent | "all" | null; batchName: string; count: number; onClose: () => void }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const name = to === "all" ? `everyone in ${batchName}` : to?.name;
  return (
    <Dialog open={!!to} onClose={onClose} title={`Message ${to === "all" ? "the batch" : (to?.name ?? "")}`}>
      <TextArea label={`To ${name}`} rows={4} autoFocus value={text} maxLength={1000} onChange={(e) => (setText(e.target.value), setErr(""))} error={err} hint="Sent in the app and by email." />
      <Button
        className="mt-4 w-full"
        onClick={() => {
          if (text.trim().length < 5) return setErr("Write a little more first");
          toast({ tone: "success", text: to === "all" ? `Sent to ${count} students` : `Sent to ${name}` });
          setText("");
          onClose();
        }}
      >
        Send
      </Button>
    </Dialog>
  );
}

/* ───────── attendance matrix with logged overrides ───────── */
type Override = { mark: Mark; reason: string; at: string };
const CELL: Record<Mark, string> = { present: "bg-success text-white", late: "bg-warning text-ink", absent: "bg-danger/15 text-danger" };
const SHORT: Record<Mark, string> = { present: "P", late: "L", absent: "A" };

export function AttendanceMatrix({ b }: { b: TBatch }) {
  const toast = useToast();
  const people = studentsOf(b.id);
  const done = sessionsOf(b.id).filter((s) => s.status === "done");
  const [over, setOver] = useStored<Record<string, Override>>(`attendance-${b.id}`, {});
  const [cell, setCell] = useState<{ st: string; s: string } | null>(null);
  const [mark, setMark] = useState<Mark>("present");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const markOf = (st: (typeof people)[number], s: (typeof done)[number]) => over[`${st.id}:${s.id}`]?.mark ?? markFor(st, s);
  const log = Object.entries(over);

  if (!done.length) return <EmptyState title="No classes yet" body="Attendance fills in automatically once classes start." />;
  return (
    <div className="space-y-4">
      <p className="flex flex-wrap items-center gap-3 text-xs text-muted">
        {(["present", "late", "absent"] as Mark[]).map((m) => (
          <span key={m} className="inline-flex items-center gap-1.5">
            <span className={`grid h-5 w-5 place-items-center rounded-md text-[10px] font-extrabold ${CELL[m]}`}>{SHORT[m]}</span>
            {m[0].toUpperCase() + m.slice(1)}
          </span>
        ))}
        <span>· Present = watched 60% of the class. Late = joined after 10 minutes. Tap a cell to change it.</span>
      </p>
      <div className="wob relative">
        <Glass most={32} />
        <div className="overflow-x-auto rounded-card">
          <table className="text-sm">
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 bg-white px-4 py-3 text-left text-xs uppercase tracking-wider text-muted">
                  Student
                </th>
                {done.map((s) => (
                  <th key={s.id} scope="col" className="px-1 py-3 text-center text-xs font-bold text-muted" title={s.topic}>
                    #{s.n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {people.map((st) => (
                <tr key={st.id} className="border-t border-line">
                  <th scope="row" className="sticky left-0 z-10 whitespace-nowrap bg-white px-4 py-2 text-left font-semibold">
                    {st.name}
                  </th>
                  {done.map((s) => {
                    const m = markOf(st, s);
                    const edited = !!over[`${st.id}:${s.id}`];
                    return (
                      <td key={s.id} className="px-1 py-1.5 text-center">
                        <button
                          onClick={() => {
                            setCell({ st: st.id, s: s.id });
                            setMark(m);
                            setReason("");
                            setErr("");
                          }}
                          aria-label={`${st.name}, class ${s.n}: ${m}${edited ? " (changed)" : ""}`}
                          className={`relative grid h-8 w-8 place-items-center rounded-lg text-[11px] font-extrabold transition-transform hover:scale-110 ${CELL[m]}`}
                        >
                          {SHORT[m]}
                          {edited && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-violet ring-2 ring-white" />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {log.length > 0 && (
        <Panel aria-labelledby="att-log">
          <h3 id="att-log" className="font-extrabold">
            Change log
          </h3>
          <ul className="mt-2 space-y-1 text-sm">
            {log.map(([k, o]) => {
              const [stId, sId] = k.split(":");
              return (
                <li key={k} className="flex flex-wrap gap-x-2">
                  <b>{people.find((p) => p.id === stId)?.name}</b> class #{done.find((s) => s.id === sId)?.n} → <Chip tone={o.mark === "absent" ? "danger" : o.mark === "late" ? "butter" : "mint"}>{o.mark}</Chip>
                  <span className="text-muted">
                    “{o.reason}” · {o.at}
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      <Dialog open={!!cell} onClose={() => setCell(null)} title="Change attendance">
        <SelectField label="Mark as" options={["present", "late", "absent"]} value={mark} onChange={(e) => setMark(e.target.value as Mark)} />
        <TextArea label="Reason (saved in the log)" rows={2} className="mt-4" value={reason} onChange={(e) => (setReason(e.target.value), setErr(""))} error={err} placeholder="e.g. Joined from a friend's phone" />
        <Button
          className="mt-4 w-full"
          onClick={() => {
            if (reason.trim().length < 4) return setErr("Add a short reason");
            setOver({ ...over, [`${cell!.st}:${cell!.s}`]: { mark, reason: reason.trim(), at: "Just now" } });
            setCell(null);
            toast({ tone: "success", text: "Attendance updated and logged" });
          }}
        >
          Save change
        </Button>
      </Dialog>
    </div>
  );
}
