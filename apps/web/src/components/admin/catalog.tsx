"use client";

/* AD-06 Courses, AD-07 Course review, AD-08 Batches, AD-14 Reviews */

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState, type MouseEvent } from "react";
import { adminCourses, adminReviews, allBatches, getCourseTitle, reviewData, type ABatch, type ACourse, type ACourseStatus, type AReview } from "@/lib/admin";
import { getTutor } from "@/lib/catalog";
import { rupees } from "@/lib/site";
import { useNow } from "@/lib/use-now";
import { CheckIcon, EyeIcon, PlayIcon, StarIcon } from "../icons";
import { Accordion, Button, Checkbox, Dialog, EmptyState, Field, SelectField, TextArea, useToast } from "../kit";
import { burstConfetti } from "../motion";
import { Bar, Chip, PageHead, Panel, PillTabs, SearchBox } from "../student/kit";
import { Avatar } from "../ui";
import { ago, Confirm, DataTable, Guard, StatusChip, Toolbar, useAudit, usePatches } from "./kit";
import { Glass } from "../glass";

/* ═════════ AD-06 Courses ═════════ */
type Course = ACourse & { featured?: boolean; comments?: string[] };
const C_CHIP: Record<ACourseStatus, ["butter" | "brand" | "mint" | "muted", string]> = { draft: ["muted", "Draft"], pending: ["brand", "Pending review"], published: ["mint", "Published"], archived: ["muted", "Archived"] };
const C_TABS = ["All", "Pending", "Published", "Draft", "Archived"] as const;
export const useCourses = () => usePatches<Course>("admin-courses", adminCourses.map((c) => ({ ...c, featured: ["dsa-placement-sprint", "quant-and-reasoning", "system-design-for-freshers"].includes(c.id) })));

export function AdminCourses() {
  const toast = useToast();
  const { log } = useAudit();
  const { list, patch } = useCourses();
  const [tab, setTab] = useState<(typeof C_TABS)[number]>("All");
  const [q, setQ] = useState("");
  const [tutor, setTutor] = useState("Any tutor");
  const [act, setAct] = useState<{ c: Course; kind: "price" | "unpublish" | "archive" } | null>(null);
  const [price, setPrice] = useState("");
  const [priceErr, setPriceErr] = useState("");
  const rows = list
    .filter((c) => tab === "All" || c.status === tab.toLowerCase())
    .filter((c) => !q || c.title.toLowerCase().includes(q.toLowerCase()))
    .filter((c) => tutor === "Any tutor" || c.tutor === tutor);
  const counts = Object.fromEntries(C_TABS.map((t) => [t, list.filter((c) => t === "All" || c.status === t.toLowerCase()).length])) as Record<(typeof C_TABS)[number], number>;
  const feature = (c: Course) => {
    patch(c.id, { featured: !c.featured });
    log({ action: c.featured ? "Removed from home page" : "Featured on home page", target: c.title });
    toast({ tone: "success", text: c.featured ? "Removed from the home page" : "Now featured on the home page" });
  };

  return (
    <Guard perm="courses">
      <PageHead title="Courses" note={`${counts.Pending} waiting for review`} />
      <PillTabs tabs={C_TABS} value={tab} onChange={setTab} counts={counts} label="Course status" className="mb-4" />
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Search courses" label="Search courses" />
        <SelectField label="Tutor" className="sm:w-56" options={["Any tutor", ...new Set(list.map((c) => c.tutor))]} value={tutor} onChange={(e) => setTutor(e.target.value)} />
      </Toolbar>
      <DataTable
        caption="Courses"
        rows={rows}
        rowKey={(c) => c.id}
        cols={[
          { key: "t", label: "Course", cell: (c) => <span className="block min-w-0 font-bold">{c.title}</span> },
          { key: "tu", label: "Tutor", cell: (c) => c.tutor },
          { key: "p", label: "Price", cell: (c) => rupees(c.pricePaise) },
          { key: "r", label: "Rating", cell: (c) => (c.rating ? `★ ${c.rating}` : "—") },
          { key: "s", label: "Status", cell: (c) => <StatusChip s={c.status} map={C_CHIP} /> },
          {
            key: "f",
            label: "Home page",
            cell: (c) =>
              c.status === "published" ? (
                <motion.button whileTap={{ scale: 0.85 }} onClick={() => feature(c)} aria-pressed={!!c.featured} aria-label={`Feature ${c.title} on the home page`} className={`grid h-11 w-11 place-items-center rounded-full ${c.featured ? "bg-butter text-ink" : "text-ink/25 hover:bg-ink/5"}`}>
                  <StarIcon width={18} height={18} />
                </motion.button>
              ) : (
                <span className="text-muted">—</span>
              ),
          },
          {
            key: "a",
            label: "Actions",
            className: "text-right",
            cell: (c) => (
              <span className="flex flex-wrap justify-end gap-1">
                {(c.status === "pending" || c.status === "draft") && (
                  <Link href={`/admin/courses/${c.id}/review`} className="inline-flex min-h-11 items-center rounded-pill bg-press text-white px-4 text-sm font-bold"><Liquid />
                    Review
                  </Link>
                )}
                {c.status === "published" && (
                  <>
                    <Link href={`/courses/${c.slug}`} target="_blank" className="inline-flex min-h-11 items-center rounded-pill px-3 text-sm font-bold hover:bg-ink/5">
                      View
                    </Link>
                    <button onClick={() => (setPrice(String(c.pricePaise / 100)), setAct({ c, kind: "price" }))} className="min-h-11 rounded-pill px-3 text-sm font-bold hover:bg-ink/5">
                      Edit price
                    </button>
                    <button onClick={() => setAct({ c, kind: "unpublish" })} className="min-h-11 rounded-pill px-3 text-sm font-bold text-danger hover:bg-ink/5">
                      Unpublish
                    </button>
                  </>
                )}
                {c.status !== "archived" && c.status !== "published" && (
                  <button onClick={() => setAct({ c, kind: "archive" })} className="min-h-11 rounded-pill px-3 text-sm font-bold text-muted hover:bg-ink/5">
                    Archive
                  </button>
                )}
              </span>
            ),
          },
        ]}
      />

      <Confirm
        open={act?.kind === "price"}
        onClose={() => (setAct(null), setPriceErr(""))}
        title={`Price for ${act?.c.title}`}
        body="Applies to new orders. People with a seat on hold keep the price they saw."
        confirmLabel="Save price"
        password
        onConfirm={() => {
          if (!act) return;
          const n = Math.round(Number(price) * 100);
          if (!(n >= 49_900 && n <= 4_999_900)) return (setPriceErr("Use a price from ₹499 to ₹49,999"), false);
          patch(act.c.id, { pricePaise: n });
          log({ action: "Changed price", target: act.c.title, before: rupees(act.c.pricePaise), after: rupees(n) });
          toast({ tone: "success", text: "Price updated" });
        }}
      >
        <Field label="Price in ₹ (GST included)" type="number" min={499} className="mt-3" value={price} onChange={(e) => (setPrice(e.target.value), setPriceErr(""))} error={priceErr} />
      </Confirm>
      <Confirm
        open={act?.kind === "unpublish"}
        onClose={() => setAct(null)}
        title="Unpublish this course?"
        body="It disappears from the catalog and cannot be bought. Students already enrolled keep access."
        confirmLabel="Unpublish"
        danger
        reason="Reason (sent to the tutor)"
        onConfirm={(why) => {
          if (!act) return;
          patch(act.c.id, { status: "draft", featured: false });
          log({ action: "Unpublished course", target: act.c.title, before: "published", after: `draft (${why})` });
        }}
      />
      <Confirm
        open={act?.kind === "archive"}
        onClose={() => setAct(null)}
        title="Archive this course?"
        body="It is hidden from the tutor's draft list. You can restore it later."
        confirmLabel="Archive"
        onConfirm={() => {
          if (!act) return;
          patch(act.c.id, { status: "archived" });
          log({ action: "Archived course", target: act.c.title, before: act.c.status, after: "archived" });
          toast({ tone: "success", text: "Archived", action: { label: "Undo", run: () => patch(act.c.id, { status: act.c.status }) } });
        }}
      />
    </Guard>
  );
}

/* ═════════ AD-07 Course review ═════════ */
export function CourseReview({ id }: { id: string }) {
  const toast = useToast();
  const { log } = useAudit();
  const { list, patch, ready } = useCourses();
  const course = list.find((c) => c.id === id);
  const data = reviewData(id);
  const [manual, setManual] = useState<Record<string, boolean>>({});
  const [dialog, setDialog] = useState<"approve" | "changes" | null>(null);
  const [comment, setComment] = useState("");
  if (!ready) return <div className="skeleton h-96 rounded-card" />;
  if (!course || !data) return <EmptyState title="Course not found" body="It may have been withdrawn by the tutor." />;

  const lectures = data.modules.reduce((n, m) => n + m.lectures.length, 0);
  const auto = [
    { id: "title", label: "Clear title (10 to 80 characters)", ok: data.title.length >= 10 && data.title.length <= 80 },
    { id: "syllabus", label: `Syllabus: ${data.modules.length} modules, ${lectures} lectures`, ok: data.modules.length >= 2 && lectures >= 6 },
    { id: "thumb", label: "Cover image added", ok: !!data.thumb },
    { id: "price", label: `Price ${rupees(data.pricePaise)} is in range`, ok: data.pricePaise >= 49_900 && data.pricePaise <= 4_999_900 },
  ];
  const checks = [
    ...auto,
    { id: "policies", label: "Follows refund and content policies", ok: !!manual.policies, manual: true },
    { id: "original", label: "No copied or misleading content", ok: !!manual.original, manual: true },
    { id: "demo", label: data.demoUrl ? "Demo video plays and is clear" : "Demo video (none attached)", ok: !!manual.demo, manual: true },
  ];
  const ready2 = checks.every((c) => c.ok);
  const decided = course.status === "published";

  return (
    <Guard perm="courses">
      <PageHead title={data.title} note={`Submitted by ${data.tutor}${course.submittedDays !== undefined ? ` · ${ago(course.submittedDays * 24)}` : ""}`} back={{ href: "/admin/courses", label: "Courses" }} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="min-w-0 space-y-4">
          <p className="flex items-center gap-2 text-sm font-bold text-violet-deep">
            <EyeIcon width={16} height={16} /> Preview: how students will see it
          </p>
          <section className={`relative overflow-hidden rounded-card border-[1.5px] p-6 sm:p-8 ${data.thumb ? "border-ink bg-ink text-white" : "border-dashed border-line bg-white/60"}`}>
            <Chip tone="brand">{data.category}</Chip>
            <h2 className="mt-3 text-[clamp(1.6rem,3.5vw,2.4rem)] font-extrabold leading-tight">{data.title}</h2>
            <p className={`mt-2 max-w-xl ${data.thumb ? "text-white/75" : "text-muted"}`}>{data.short}</p>
            <p className="mt-4 text-sm">
              {data.level} · {data.language} · by <b>{data.tutor}</b>
            </p>
            <p className="mt-4 text-3xl font-extrabold">{rupees(data.pricePaise)}</p>
            {!data.thumb && <p className="mt-3 text-sm font-semibold text-danger">No cover image yet</p>}
          </section>
          {data.demoUrl && (
            <div className="relative grid aspect-video place-items-center rounded-card bg-ink text-white">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-white text-ink">
                <PlayIcon width={24} height={24} />
              </span>
              <span className="absolute bottom-3 left-4 text-xs text-white/60">Demo video</span>
            </div>
          )}
          <Panel>
            <h3 className="text-lg font-extrabold">What you will learn</h3>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {data.learn.map((l) => (
                <li key={l} className="flex gap-2 text-sm">
                  <CheckIcon width={16} height={16} className="mt-0.5 shrink-0 text-success" /> {l}
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h3 className="mb-3 text-lg font-extrabold">Syllabus</h3>
            <Accordion items={data.modules.map((m, i) => ({ q: `${i + 1}. ${m.title}`, a: <ul className="space-y-1 text-sm">{m.lectures.map((l) => <li key={l.title} className="flex justify-between gap-2"><span>{l.title}</span><span className="text-muted">{l.mins} min</span></li>)}</ul> }))} />
          </Panel>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6">
          <Panel aria-labelledby="qc-h">
            <h2 id="qc-h" className="font-extrabold">
              Quality checklist
            </h2>
            <ul className="mt-3 space-y-2">
              {checks.map((c) =>
                "manual" in c ? (
                  <li key={c.id}>
                    <Checkbox label={c.label} checked={c.ok} onChange={(v) => setManual({ ...manual, [c.id]: v })} />
                  </li>
                ) : (
                  <li key={c.id} className="flex items-start gap-2.5 text-sm">
                    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${c.ok ? "bg-success text-white" : "bg-danger text-white"}`} aria-hidden>
                      {c.ok ? <CheckIcon width={11} height={11} strokeWidth={3} /> : "!"}
                    </span>
                    <span>
                      <span className="sr-only">{c.ok ? "Passed: " : "Missing: "}</span>
                      {c.label}
                    </span>
                  </li>
                ),
              )}
            </ul>
          </Panel>
          <Panel aria-labelledby="cm-h">
            <h2 id="cm-h" className="font-extrabold">
              Comments to the tutor
            </h2>
            <ul className="mt-2 space-y-2">
              {(course.comments ?? []).map((c, i) => (
                <li key={i} className="rounded-2xl bg-violet-soft p-3 text-sm">
                  {c}
                </li>
              ))}
            </ul>
            <TextArea label="Comment" rows={2} className="mt-2" value={comment} onChange={(e) => setComment(e.target.value)} />
            <Button variant="ghost" className="mt-2" disabled={comment.trim().length < 3} onClick={() => (patch(course.id, { comments: [...(course.comments ?? []), comment.trim()] }), setComment(""), toast({ tone: "success", text: "Comment saved. The tutor sees it with your decision." }))}>
              Add comment
            </Button>
          </Panel>
          {decided ? (
            <p className="rounded-2xl bg-mint/40 p-4 text-sm font-bold">Published. It is live in the catalog.</p>
          ) : (
            <div className="space-y-2">
              <Button className="w-full" disabled={!ready2} onClick={() => setDialog("approve")}>
                Approve and publish
              </Button>
              {!ready2 && <p className="text-center text-xs text-muted">Tick every check to approve</p>}
              <Button variant="ghost" className="w-full" onClick={() => setDialog("changes")}>
                Request changes
              </Button>
            </div>
          )}
        </aside>
      </div>

      <Confirm
        open={dialog === "approve"}
        onClose={() => setDialog(null)}
        title="Publish this course?"
        body="It goes live in the catalog now and the tutor is told by email."
        confirmLabel="Publish"
        onConfirm={() => {
          patch(course.id, { status: "published" });
          log({ action: "Approved course", target: data.title, before: course.status, after: "published" });
          burstConfetti(window.innerWidth / 2, window.innerHeight / 3, 30);
          toast({ tone: "success", text: "Published" });
        }}
      />
      <Confirm
        open={dialog === "changes"}
        onClose={() => setDialog(null)}
        title="Request changes"
        body="The course goes back to draft. The tutor sees your message and comments."
        confirmLabel="Send to tutor"
        reason="What needs to change?"
        onConfirm={(why) => {
          patch(course.id, { status: "draft", comments: [...(course.comments ?? []), why] });
          log({ action: "Requested course changes", target: data.title, before: course.status, after: `draft (${why})` });
          toast({ tone: "success", text: "Sent to the tutor" });
        }}
      />
    </Guard>
  );
}

/* ═════════ AD-08 Batches ═════════ */
type Batch = ABatch & { status?: "cancelled" | "postponed"; postponedTo?: string; mergedInto?: string };
type BStatus = "upcoming" | "ongoing" | "completed" | "full" | "cancelled" | "postponed" | "merged";
const B_CHIP: Record<BStatus, ["violet" | "mint" | "muted" | "ink" | "danger" | "butter", string]> = { upcoming: ["violet", "Upcoming"], ongoing: ["mint", "Ongoing"], completed: ["muted", "Completed"], full: ["ink", "Full"], cancelled: ["danger", "Cancelled"], postponed: ["butter", "Postponed"], merged: ["muted", "Merged"] };
const DAY = 86_400_000;
function batchState(b: Batch, now: number): BStatus {
  if (b.mergedInto) return "merged";
  if (b.status) return b.status;
  const start = new Date(b.postponedTo ?? b.start).getTime();
  const end = start + b.weeks * 7 * DAY;
  if (now > end) return "completed";
  if (now >= start) return "ongoing";
  return b.seatsLeft === 0 ? "full" : "upcoming";
}
function nextClass(b: Batch, now: number) {
  const start = new Date(b.postponedTo ?? b.start).getTime();
  const [h, m] = b.time.split(":").map(Number);
  for (let k = 0; k < 14; k++) {
    const d = new Date(Math.max(now, start) + k * DAY);
    d.setHours(h, m, 0, 0);
    if (d.getTime() > now && b.days.includes(d.getDay())) return d.toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  }
  return "—";
}

export function AdminBatches() {
  const toast = useToast();
  const { log } = useAudit();
  const now = useNow(60_000);
  const { list, patch } = usePatches<Batch>("admin-batches", allBatches.filter((b) => b.course.status === "active"));
  const [tab, setTab] = useState<"All" | "Upcoming" | "Ongoing" | "Low enrollment" | "Closed">("All");
  const [act, setAct] = useState<{ b: Batch; kind: "cancel" | "postpone" | "merge" | "min" | "open" | "edit" } | null>(null);
  const [val, setVal] = useState("");
  const [target, setTarget] = useState("");
  const [err, setErr] = useState("");
  const st = (b: Batch) => (now ? batchState(b, now) : "upcoming");
  const low = (b: Batch) => (st(b) === "upcoming" || st(b) === "postponed") && b.filled < b.minStudents;
  const rows = list.filter((b) => (tab === "All" ? true : tab === "Upcoming" ? st(b) === "upcoming" || st(b) === "full" : tab === "Ongoing" ? st(b) === "ongoing" : tab === "Low enrollment" ? low(b) : ["completed", "cancelled", "merged"].includes(st(b))));
  const same = act ? list.filter((x) => x.course.slug === act.b.course.slug && x.id !== act.b.id && !x.mergedInto && !x.status) : [];
  const open = (b: Batch, kind: NonNullable<typeof act>["kind"], v = "") => (setErr(""), setVal(v), setTarget(""), setAct({ b, kind }));

  return (
    <Guard perm="batches">
      <PageHead title="Batches" note={`${list.filter(low).length} below their minimum`} />
      <PillTabs tabs={["All", "Upcoming", "Ongoing", "Low enrollment", "Closed"] as const} value={tab} onChange={setTab} label="Batch status" className="mb-4" />
      <DataTable
        caption="Batches"
        rows={rows}
        rowKey={(b) => b.id}
        cols={[
          {
            key: "c",
            label: "Batch",
            cell: (b) => (
              <button onClick={() => open(b, "open")} className="min-h-11 text-left">
                <span className="block font-bold underline-offset-2 hover:underline">{b.course.title}</span>
                <span className="block text-xs font-normal text-muted">
                  {b.id} · starts {new Date(b.postponedTo ?? b.start).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · {b.time} IST
                </span>
              </button>
            ),
          },
          {
            key: "s",
            label: "Seats",
            cell: (b) => (
              <span className="block w-32">
                <span className="text-sm font-bold">
                  {b.filled}/{b.seatsTotal}
                </span>
                {low(b) && <span className="ml-1 text-xs font-bold text-danger">min {b.minStudents}</span>}
                <Bar value={b.filled / b.seatsTotal} tone={low(b) ? "danger" : "violet"} className="mt-1" label={`${b.filled} of ${b.seatsTotal} seats`} />
              </span>
            ),
          },
          { key: "st", label: "Status", cell: (b) => <StatusChip s={st(b)} map={B_CHIP} /> },
          { key: "n", label: "Next class", cell: (b) => (now && ["upcoming", "ongoing", "full", "postponed"].includes(st(b)) ? nextClass(b, now) : "—") },
          {
            key: "a",
            label: "Actions",
            className: "text-right",
            cell: (b) =>
              ["cancelled", "merged", "completed"].includes(st(b)) ? (
                <span className="text-xs text-muted">Closed</span>
              ) : (
                <span className="flex flex-wrap justify-end gap-1 text-sm font-bold">
                  <button onClick={() => open(b, "edit", String(b.seatsTotal))} className="min-h-11 rounded-pill px-3 hover:bg-ink/5">Edit</button>
                  <button onClick={() => open(b, "min", String(b.minStudents))} className="min-h-11 rounded-pill px-3 hover:bg-ink/5">Minimum</button>
                  <button onClick={() => open(b, "postpone")} className="min-h-11 rounded-pill px-3 hover:bg-ink/5">Postpone</button>
                  <button onClick={() => open(b, "merge")} className="min-h-11 rounded-pill px-3 hover:bg-ink/5">Merge</button>
                  <button onClick={() => open(b, "cancel")} className="min-h-11 rounded-pill px-3 text-danger hover:bg-ink/5">Cancel</button>
                </span>
              ),
          },
        ]}
      />

      <Dialog open={act?.kind === "open"} onClose={() => setAct(null)} title={act?.b.course.title ?? ""}>
        {act && (
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Batch", act.b.id],
              ["Tutor", getTutor(act.b.course.tutor)?.name ?? ""],
              ["Starts", new Date(act.b.postponedTo ?? act.b.start).toLocaleDateString("en-IN", { day: "numeric", month: "long" })],
              ["Days and time", `${act.b.days.map((d) => "Sun Mon Tue Wed Thu Fri Sat".split(" ")[d]).join(", ")} · ${act.b.time} IST`],
              ["Length", `${act.b.weeks} weeks`],
              ["Seats", `${act.b.filled} of ${act.b.seatsTotal}`],
              ["Revenue", rupees(act.b.filled * act.b.pricePaise)],
              ["Price", rupees(act.b.pricePaise)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </Dialog>

      <Confirm
        open={act?.kind === "edit"}
        onClose={() => setAct(null)}
        title="Edit seats"
        confirmLabel="Save"
        onConfirm={() => {
          if (!act) return;
          const n = Number(val);
          if (!(n >= act.b.filled && n <= 200)) return (setErr(`At least ${act.b.filled} (seats already sold), at most 200`), false);
          patch(act.b.id, { seatsTotal: n, seatsLeft: n - act.b.filled });
          log({ action: "Changed batch seats", target: act.b.id, before: String(act.b.seatsTotal), after: String(n) });
        }}
      >
        <Field label="Total seats" type="number" className="mt-2" value={val} onChange={(e) => (setVal(e.target.value), setErr(""))} error={err} />
      </Confirm>
      <Confirm
        open={act?.kind === "min"}
        onClose={() => setAct(null)}
        title="Minimum students"
        body="If the batch has fewer students than this 3 days before it starts, we ask you to postpone, merge or cancel it."
        confirmLabel="Save"
        onConfirm={() => {
          if (!act) return;
          const n = Number(val);
          if (!(n >= 1 && n <= act.b.seatsTotal)) return (setErr(`Between 1 and ${act.b.seatsTotal}`), false);
          patch(act.b.id, { minStudents: n });
          log({ action: "Set batch minimum", target: act.b.id, before: String(act.b.minStudents), after: String(n) });
        }}
      >
        <Field label="Minimum" type="number" className="mt-3" value={val} onChange={(e) => (setVal(e.target.value), setErr(""))} error={err} />
      </Confirm>
      <Confirm
        open={act?.kind === "postpone"}
        onClose={() => setAct(null)}
        title="Postpone batch"
        body={`All ${act?.b.filled ?? 0} students are told the new date and can ask for a full refund.`}
        confirmLabel="Postpone"
        reason="Reason (sent to students)"
        onConfirm={(why) => {
          if (!act) return;
          if (!val || new Date(val) <= new Date(act.b.postponedTo ?? act.b.start)) return (setErr("Pick a date after the current start"), false);
          patch(act.b.id, { postponedTo: val, status: "postponed" });
          log({ action: "Postponed batch", target: act.b.id, before: act.b.postponedTo ?? act.b.start, after: `${val} (${why})` });
          toast({ tone: "success", text: "Batch postponed. Students notified." });
        }}
      >
        <Field label="New start date" type="date" className="mt-3" value={val} onChange={(e) => (setVal(e.target.value), setErr(""))} error={err} />
      </Confirm>
      <Confirm
        open={act?.kind === "merge"}
        onClose={() => setAct(null)}
        title="Merge into another batch"
        body="Students move to the other batch and are told the new schedule. Anyone who cannot make it can ask for a full refund."
        confirmLabel="Merge batches"
        password
        onConfirm={() => {
          if (!act) return;
          const t = list.find((x) => x.id === target);
          if (!t) return (setErr("Pick the batch to merge into"), false);
          if (t.seatsLeft < act.b.filled) return (setErr(`Only ${t.seatsLeft} seats left there; ${act.b.filled} needed`), false);
          patch(t.id, { seatsLeft: t.seatsLeft - act.b.filled });
          patch(act.b.id, { mergedInto: t.id });
          log({ action: "Merged batches", target: `${act.b.id} → ${t.id}`, after: `${act.b.filled} students moved` });
          toast({ tone: "success", text: `Merged into ${t.id}` });
        }}
      >
        {same.length ? (
          <SelectField label="Merge into" className="mt-3" options={same.map((x) => `${x.id} · ${x.seatsLeft} seats left`)} onChange={(e) => (setTarget(e.target.value.split(" ")[0]), setErr(""))} error={err} />
        ) : (
          <p className="mt-3 rounded-2xl bg-butter/40 p-3 text-sm">This course has no other open batch to merge into.</p>
        )}
      </Confirm>
      <Confirm
        open={act?.kind === "cancel"}
        onClose={() => setAct(null)}
        title="Cancel this batch?"
        body={`Refunds start automatically for all ${act?.b.filled ?? 0} students (${rupees((act?.b.filled ?? 0) * (act?.b.pricePaise ?? 0))}) and they are told by email and WhatsApp. This cannot be undone.`}
        confirmLabel="Cancel batch and refund"
        danger
        typed={act?.b.id}
        password
        reason="Reason (sent to students)"
        onConfirm={(why) => {
          if (!act) return;
          patch(act.b.id, { status: "cancelled" });
          log({ action: "Cancelled batch", target: act.b.id, before: "active", after: `cancelled, ${act.b.filled} refunds started (${why})` });
          toast({ tone: "success", text: `${act.b.filled} refunds started` });
        }}
      />
    </Guard>
  );
}

/* ═════════ AD-14 Reviews ═════════ */
type Review = AReview & { adminReply?: string; deleted?: boolean };
const R_TABS = ["Pending", "Reported", "Approved", "Hidden"] as const;

export function AdminReviews() {
  const toast = useToast();
  const { log } = useAudit();
  const { list, patch } = usePatches<Review>("admin-reviews", adminReviews);
  const [tab, setTab] = useState<(typeof R_TABS)[number]>("Pending");
  const [reply, setReply] = useState<Review | null>(null);
  const [text, setText] = useState("");
  const [del, setDel] = useState<Review | null>(null);
  const live = list.filter((r) => !r.deleted);
  const shown = live.filter((r) => r.status === tab.toLowerCase());
  const counts = Object.fromEntries(R_TABS.map((t) => [t, live.filter((r) => r.status === t.toLowerCase()).length])) as Record<(typeof R_TABS)[number], number>;
  const set = (r: Review, status: AReview["status"], e?: MouseEvent) => {
    patch(r.id, { status });
    log({ action: status === "approved" ? "Approved review" : "Hid review", target: `${r.student} on ${getCourseTitle(r.course)}`, before: r.status, after: status });
    if (e && status === "approved") burstConfetti(e.clientX, e.clientY, 12);
    toast({ tone: "success", text: status === "approved" ? "Review is live" : "Review hidden", action: { label: "Undo", run: () => patch(r.id, { status: r.status }) } });
  };

  return (
    <Guard perm="reviews">
      <PageHead title="Reviews" note={`${counts.Pending} to check · ${counts.Reported} reported`} />
      <PillTabs tabs={R_TABS} value={tab} onChange={setTab} counts={counts} label="Review status" className="mb-4" />
      {shown.length ? (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {shown.map((r) => (
              <motion.li key={r.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className={`wob relative flex flex-col rounded-card p-5 ${r.status === "reported" ? "[--rim:var(--color-danger)]" : ""}`}>
                <Glass most={32} />
                <div className="flex items-center gap-3">
                  <Avatar seed={r.seed} size={40} ring={false} />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate">{r.student}</b>
                    <span className="block truncate text-xs text-muted">
                      {getCourseTitle(r.course)} · {ago(r.daysAgo * 24 + 2)}
                    </span>
                  </span>
                  <span className="flex text-butter" aria-label={`${r.rating} of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <StarIcon key={n} width={14} height={14} className={n <= r.rating ? "" : "text-ink/15"} />
                    ))}
                  </span>
                </div>
                {r.report && <Chip tone="danger" className="mt-3 self-start">Reported: {r.report}</Chip>}
                <p className="mt-3 flex-1 text-sm leading-relaxed">“{r.text}”</p>
                {r.adminReply && <p className="mt-3 rounded-2xl bg-violet-soft p-3 text-sm"><b>Team reply:</b> {r.adminReply}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  {r.status !== "approved" && (
                    <Button onClick={(e) => set(r, "approved", e)}>
                      Approve
                    </Button>
                  )}
                  {r.status !== "hidden" && (
                    <Button variant="ghost" onClick={() => set(r, "hidden")}>
                      Hide
                    </Button>
                  )}
                  <Button variant="ghost" onClick={() => (setText(r.adminReply ?? ""), setReply(r))}>
                    Reply
                  </Button>
                  <Button variant="ghost" className="!text-danger" onClick={() => setDel(r)}>
                    Delete
                  </Button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <EmptyState title="Nothing here" body={tab === "Pending" ? "Every new review has been checked." : "No reviews with this status."} />
      )}

      <Dialog open={!!reply} onClose={() => setReply(null)} title="Reply as the team">
        <TextArea label="Reply (public, under the review)" rows={4} autoFocus value={text} onChange={(e) => setText(e.target.value)} />
        <Button
          className="mt-4 w-full"
          disabled={text.trim().length < 5}
          onClick={() => {
            if (!reply) return;
            patch(reply.id, { adminReply: text.trim() });
            log({ action: "Replied to review", target: `${reply.student} on ${getCourseTitle(reply.course)}`, after: text.trim() });
            setReply(null);
            toast({ tone: "success", text: "Reply posted" });
          }}
        >
          Post reply
        </Button>
      </Dialog>
      <Confirm
        open={!!del}
        onClose={() => setDel(null)}
        title="Delete this review?"
        body="Use for spam, abuse or personal data. To keep it but take it off the page, choose Hide instead."
        confirmLabel="Delete review"
        danger
        reason="Reason"
        onConfirm={(why) => {
          if (!del) return;
          patch(del.id, { deleted: true });
          log({ action: "Deleted review", target: `${del.student} on ${getCourseTitle(del.course)}`, before: del.status, after: `deleted (${why})` });
          toast({ tone: "success", text: "Deleted", action: { label: "Undo", run: () => patch(del.id, { deleted: false }) } });
        }}
      />
    </Guard>
  );
}
