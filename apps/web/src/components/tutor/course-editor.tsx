"use client";

/* T-03 Course editor (Basics, Syllabus, Pricing, Media, Details, SEO) with autosave and a
   submit checklist. T-04 Syllabus builder lives in the Syllabus tab. */

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, Reorder, useDragControls } from "motion/react";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent as RPointerEvent } from "react";
import { CATEGORIES, type Category, type Language, type Level } from "@/lib/catalog";
import { courseChecklist, COMMISSION, GATEWAY_FEE, type Lecture, type Module, type TCourse } from "@/lib/tutor";
import { useNow } from "@/lib/use-now";
import { CheckIcon, ChevronDown, CloseIcon, DotsIcon, EyeIcon, PlusIcon, UploadIcon } from "../icons";
import { Button, Dialog, EmptyState, Field, SelectField, TextArea, useToast } from "../kit";
import { burstConfetti } from "../motion";
import { Chip, PageHead, Panel } from "../student/kit";
import { useTCourses } from "./course-store";
import { COURSE_CHIP, money, TONE_BG } from "./kit";
import { Glass } from "../glass";

const TABS = ["Basics", "Syllabus", "Pricing", "Media", "Details", "SEO"] as const;
type Tab = (typeof TABS)[number];
const SUGGESTED: Partial<Record<Category, [number, number]>> = { DSA: [349900, 699900], Aptitude: [149900, 299900], "System Design": [399900, 799900], "Core CS": [199900, 399900] };
const rid = () => Math.random().toString(36).slice(2, 9);

export function CourseEditor({ id }: { id: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const now = useNow(15_000);
  const { get, save, ready } = useTCourses();
  const found = get(id);
  const [draft, setDraft] = useState<TCourse | null>(null);
  const [tab, setTab] = useState<Tab>("Basics");
  const [savedAt, setSavedAt] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(params.get("preview") === "1");
  const [confirm, setConfirm] = useState(false);
  const [original, setOriginal] = useState<TCourse | null>(null); // as it was before this visit's first edit
  const c = draft ?? found;

  // autosave a moment after the last change
  useEffect(() => {
    if (!draft) return;
    const t = setTimeout(() => {
      save(draft);
      setSavedAt(Date.now());
      setDirty(false);
    }, 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- save is a fresh closure each render
  }, [draft]);

  if (!ready) return <div className="skeleton h-96 rounded-card" aria-busy="true" aria-label="Loading course" />;
  if (!c) return <EmptyState title="Course not found" body="It may have been deleted, or it belongs to another tutor." action={<Button onClick={() => router.push("/tutor/courses")}>Back to my courses</Button>} />;

  const set = (patch: Partial<TCourse>) => {
    if (!original) setOriginal(c);
    setDraft({ ...c, ...patch });
    setDirty(true);
  };
  const checks = courseChecklist(c);
  const ready2submit = checks.every((x) => x.ok);
  const tabOk = Object.fromEntries(TABS.map((t) => [t, checks.filter((x) => x.tab === t).every((x) => x.ok)]));
  const needsReapproval = c.status === "published" && !!original && (c.pricePaise !== original.pricePaise || JSON.stringify(c.modules) !== JSON.stringify(original.modules));
  const [tone, label] = COURSE_CHIP[c.status];
  const savedLabel = dirty ? "Saving…" : !savedAt ? `Saved ${c.updated.toLowerCase()}` : !now || now - savedAt < 60_000 ? "Saved just now" : `Saved ${Math.round((now - savedAt) / 60_000)} min ago`;

  const submit = (e: MouseEvent) => {
    if (!ready2submit) return;
    set({ status: "pending", reason: undefined });
    setOriginal({ ...c });
    setConfirm(false);
    burstConfetti(e.clientX, e.clientY, 28);
    toast({ tone: "success", text: "Sent for approval. We usually review within 2 working days." });
  };

  return (
    <>
      <PageHead title="" back={{ href: "/tutor/courses", label: "My courses" }} />
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={tone}>{label}</Chip>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted" aria-live="polite">
              {dirty ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-muted border-r-transparent" /> : <CheckIcon width={12} height={12} strokeWidth={3} className="text-success" />} {savedLabel}
            </span>
          </div>
          <h1 className="mt-2 text-[clamp(1.6rem,1.3rem+1.2vw,2.4rem)] font-extrabold leading-tight tracking-tight">{c.title || "Untitled course"}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => setPreview(true)}>
            <EyeIcon width={17} height={17} /> Preview as student
          </Button>
          {c.status !== "pending" && c.status !== "archived" && (c.status !== "published" || needsReapproval) && (
            <Button disabled={!ready2submit} onClick={() => setConfirm(true)} title={ready2submit ? undefined : "Finish the checklist first"}>
              {c.status === "published" ? "Submit changes" : c.status === "rejected" ? "Resubmit" : "Submit for approval"}
            </Button>
          )}
        </div>
      </div>

      {c.status === "rejected" && c.reason && (
        <div className="mb-5 rounded-card border-[1.5px] border-danger/30 bg-danger/5 p-4 text-sm">
          <p className="font-bold text-danger">Feedback from the review team</p>
          <p className="mt-1">{c.reason}</p>
        </div>
      )}
      {c.status === "published" && (
        <p className="mb-5 rounded-2xl bg-violet-soft p-3 text-sm">
          This course is live. Small edits go live straight away. Changes to <b>price</b> or <b>syllabus</b> need a quick re-approval{needsReapproval && <b className="text-violet-deep"> (you have made one)</b>}.
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <div className="min-w-0">
          <div role="tablist" aria-label="Editor sections" className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto py-1">
            {TABS.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`relative flex min-h-11 shrink-0 items-center gap-2 rounded-pill px-4 text-sm font-bold ${tab === t ? "text-white" : "bg-white/70 text-ink/75 hover:bg-white"}`}
              >
                {tab === t && <motion.span layoutId="editor-tab" className="absolute inset-0 rounded-pill bg-ink" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                <span className={`relative grid h-5 w-5 place-items-center rounded-full text-[10px] ${tabOk[t] ? "bg-success text-white" : tab === t ? "bg-white/20" : "bg-ink/10"}`}>
                  {tabOk[t] ? <CheckIcon width={11} height={11} strokeWidth={3} /> : TABS.indexOf(t) + 1}
                </span>
                <span className="relative">{t}</span>
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.2 }}>
              {tab === "Basics" && <Basics c={c} set={set} />}
              {tab === "Syllabus" && <SyllabusBuilder modules={c.modules} onChange={(modules) => set({ modules })} />}
              {tab === "Pricing" && <Pricing c={c} set={set} />}
              {tab === "Media" && <Media c={c} set={set} />}
              {tab === "Details" && <Details c={c} set={set} />}
              {tab === "SEO" && <Seo c={c} set={set} />}
            </motion.div>
          </AnimatePresence>
        </div>

        <Panel className="lg:sticky lg:top-6" aria-labelledby="checklist">
          <h2 id="checklist" className="font-extrabold">
            Before you submit
          </h2>
          <div className="mt-2 h-2 overflow-hidden rounded-pill bg-ink/8">
            <motion.div className="h-full rounded-pill bg-success" animate={{ width: `${(checks.filter((x) => x.ok).length / checks.length) * 100}%` }} />
          </div>
          <ul className="mt-3 space-y-1">
            {checks.map((x) => (
              <li key={x.label}>
                <button onClick={() => setTab(x.tab)} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-left text-sm hover:bg-white">
                  <motion.span
                    animate={x.ok ? { scale: [1, 1.3, 1] } : {}}
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${x.ok ? "bg-success text-white" : "border-[1.5px] border-line bg-white"}`}
                  >
                    {x.ok && <CheckIcon width={12} height={12} strokeWidth={3} />}
                  </motion.span>
                  <span className={x.ok ? "text-muted line-through" : "font-semibold"}>{x.label}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">{ready2submit ? "All set. Submit when you are happy with it." : "Submit unlocks when every item is ticked."}</p>
        </Panel>
      </div>

      <PreviewDialog c={c} open={preview} onClose={() => setPreview(false)} />
      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Send for review?">
        <p className="text-muted">The review team checks the syllabus, pricing and page. You can keep editing while it is in review.</p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            Not yet
          </Button>
          <Button onClick={submit}>Send for review</Button>
        </div>
      </Dialog>
    </>
  );
}

type Edit = { c: TCourse; set: (p: Partial<TCourse>) => void };

/* ───────── Basics ───────── */
function Basics({ c, set }: Edit) {
  const [tag, setTag] = useState("");
  const addTag = () => {
    const t = tag.trim();
    if (t && !c.tags.includes(t) && c.tags.length < 6) set({ tags: [...c.tags, t] });
    setTag("");
  };
  return (
    <Panel className="space-y-4">
      <Field label="Course title" autoFocus value={c.title} maxLength={70} onChange={(e) => set({ title: e.target.value })} error={c.title.trim().length < 5 ? "Use at least 5 characters" : undefined} hint={`${c.title.length}/70`} />
      <TextArea label="Short description" rows={2} maxLength={140} value={c.short} onChange={(e) => set({ short: e.target.value })} hint={`${c.short.length}/140 · shown on course cards`} error={c.short && c.short.trim().length < 20 ? "A little more, please (20 characters or more)" : undefined} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField label="Category" options={CATEGORIES} value={c.category} onChange={(e) => set({ category: e.target.value as Category })} />
        <SelectField label="Language" options={["English", "Hinglish", "Hindi"]} value={c.language} onChange={(e) => set({ language: e.target.value as Language })} />
      </div>
      <SelectField label="Level" options={["Beginner", "Intermediate", "Advanced"]} value={c.level} onChange={(e) => set({ level: e.target.value as Level })} />
      <div>
        <label htmlFor="tag" className="mb-1.5 block text-sm font-semibold">
          Tags <span className="font-medium text-muted">(up to 6, press Enter)</span>
        </label>
        <div className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-2xl border-[1.5px] border-line bg-white p-2 focus-within:border-brand">
          <AnimatePresence>
            {c.tags.map((t) => (
              <motion.span key={t} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="inline-flex items-center gap-1 rounded-pill bg-violet-soft py-1 pl-3 pr-1 text-sm font-semibold text-violet-deep">
                {t}
                <button onClick={() => set({ tags: c.tags.filter((x) => x !== t) })} aria-label={`Remove ${t}`} className="grid h-7 w-7 place-items-center rounded-full hover:bg-white/60">
                  <CloseIcon width={12} height={12} />
                </button>
              </motion.span>
            ))}
          </AnimatePresence>
          <input
            id="tag"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addTag();
              }
            }}
            onBlur={addTag}
            maxLength={24}
            placeholder={c.tags.length ? "" : "e.g. Graphs"}
            className="min-w-24 flex-1 bg-transparent px-2 text-[15px] outline-none"
          />
        </div>
      </div>
    </Panel>
  );
}

/* ───────── T-04 Syllabus builder ───────── */
function SyllabusBuilder({ modules, onChange }: { modules: Module[]; onChange: (m: Module[]) => void }) {
  const [open, setOpen] = useState<string[]>(modules.map((m) => m.id));
  const [bulk, setBulk] = useState<string | null>(null);
  const lectures = modules.reduce((n, m) => n + m.lectures.length, 0);
  const mins = modules.reduce((n, m) => n + m.lectures.reduce((a, l) => a + (l.mins || 0), 0), 0);
  const setMod = (id: string, patch: Partial<Module>) => onChange(modules.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  const addModule = () => {
    const m = { id: rid(), title: `Module ${modules.length + 1}`, lectures: [] };
    onChange([...modules, m]);
    setOpen((o) => [...o, m.id]);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-card bg-ink p-4 text-white">
        {[
          [modules.length, "modules"],
          [lectures, "lectures"],
          [`${Math.floor(mins / 60)}h ${mins % 60}m`, "total"],
        ].map(([v, l]) => (
          <span key={l} className="rounded-2xl bg-white/10 px-4 py-2">
            <motion.b key={String(v)} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="block text-xl font-extrabold">
              {v}
            </motion.b>
            <span className="text-xs text-white/60">{l}</span>
          </span>
        ))}
        <span className="ml-auto flex gap-1">
          <button onClick={() => setOpen(modules.map((m) => m.id))} className="min-h-11 rounded-pill px-3 text-sm font-bold hover:bg-white/10">
            Expand all
          </button>
          <button onClick={() => setOpen([])} className="min-h-11 rounded-pill px-3 text-sm font-bold hover:bg-white/10">
            Collapse all
          </button>
        </span>
      </div>

      {modules.length ? (
        <Reorder.Group axis="y" values={modules} onReorder={onChange} className="space-y-3">
          {modules.map((m, i) => (
            <ModuleRow
              key={m.id}
              m={m}
              i={i}
              open={open.includes(m.id)}
              onToggle={() => setOpen((o) => (o.includes(m.id) ? o.filter((x) => x !== m.id) : [...o, m.id]))}
              onChange={(patch) => setMod(m.id, patch)}
              onRemove={() => onChange(modules.filter((x) => x.id !== m.id))}
              onBulk={() => setBulk(m.id)}
            />
          ))}
        </Reorder.Group>
      ) : (
        <EmptyState title="No modules yet" body="Group your classes into modules, like “Arrays” or “Dynamic programming”." />
      )}
      <Button variant="ghost" className="w-full" onClick={addModule}>
        <PlusIcon width={17} height={17} /> Add module
      </Button>
      <BulkAdd
        open={!!bulk}
        onClose={() => setBulk(null)}
        onAdd={(titles) => {
          const m = modules.find((x) => x.id === bulk)!;
          setMod(m.id, { lectures: [...m.lectures, ...titles.map((t) => ({ id: rid(), title: t, desc: "", mins: 60 }))] });
          setBulk(null);
        }}
      />
    </div>
  );
}

function Handle({ onPointerDown, label }: { onPointerDown: (e: RPointerEvent) => void; label: string }) {
  return (
    <button onPointerDown={onPointerDown} aria-label={label} className="grid h-11 w-8 shrink-0 cursor-grab touch-none place-items-center rounded-xl text-muted hover:bg-ink/5 active:cursor-grabbing">
      <DotsIcon width={16} height={16} className="rotate-90" />
    </button>
  );
}

function ModuleRow({ m, i, open, onToggle, onChange, onRemove, onBulk }: { m: Module; i: number; open: boolean; onToggle: () => void; onChange: (p: Partial<Module>) => void; onRemove: () => void; onBulk: () => void }) {
  const drag = useDragControls();
  const mins = m.lectures.reduce((a, l) => a + (l.mins || 0), 0);
  const setLec = (id: string, patch: Partial<Lecture>) => onChange({ lectures: m.lectures.map((l) => (l.id === id ? { ...l, ...patch } : l)) });
  return (
    <Reorder.Item value={m} dragListener={false} dragControls={drag} className="wob relative rounded-card" whileDrag={{ scale: 1.02 }}>
      <Glass most={32} />
      <div className="flex items-center gap-2 p-3">
        <Handle onPointerDown={(e) => drag.start(e)} label={`Drag to move module ${i + 1}`} />
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-sm font-extrabold text-brand-deep">{String(i + 1).padStart(2, "0")}</span>
        <label className="min-w-0 flex-1">
          <span className="sr-only">Module title</span>
          <input value={m.title} onChange={(e) => onChange({ title: e.target.value })} className="h-11 w-full rounded-xl bg-transparent px-2 font-bold outline-none focus:bg-white" />
        </label>
        <span className="hidden text-xs font-semibold text-muted sm:block">
          {m.lectures.length} · {mins} min
        </span>
        <button onClick={onToggle} aria-expanded={open} aria-label={open ? "Collapse" : "Expand"} className="grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5">
          <motion.span animate={{ rotate: open ? 180 : 0 }}>
            <ChevronDown width={18} height={18} />
          </motion.span>
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="border-t border-line p-3">
              <Reorder.Group axis="y" values={m.lectures} onReorder={(lectures) => onChange({ lectures })} className="space-y-2">
                {m.lectures.map((l, j) => (
                  <LectureRow key={l.id} l={l} n={j + 1} onChange={(p) => setLec(l.id, p)} onRemove={() => onChange({ lectures: m.lectures.filter((x) => x.id !== l.id) })} />
                ))}
              </Reorder.Group>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => onChange({ lectures: [...m.lectures, { id: rid(), title: "", desc: "", mins: 60 }] })} className="inline-flex min-h-11 items-center gap-1.5 rounded-pill bg-ink px-4 text-sm font-bold text-white"><Liquid />
                  <PlusIcon width={15} height={15} /> Lecture
                </button>
                <button onClick={onBulk} className="inline-flex min-h-11 items-center rounded-pill bg-ink/5 px-4 text-sm font-bold hover:bg-ink/10"><Liquid clear />
                  Paste a list
                </button>
                <button onClick={onRemove} className="ml-auto inline-flex min-h-11 items-center rounded-pill px-4 text-sm font-bold text-danger hover:bg-danger/10">
                  Delete module
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Reorder.Item>
  );
}

function LectureRow({ l, n, onChange, onRemove }: { l: Lecture; n: number; onChange: (p: Partial<Lecture>) => void; onRemove: () => void }) {
  const drag = useDragControls();
  return (
    <Reorder.Item value={l} dragListener={false} dragControls={drag} className="flex items-start gap-2 rounded-2xl bg-app p-2" whileDrag={{ scale: 1.02 }}>
      <Handle onPointerDown={(e) => drag.start(e)} label={`Drag to move lecture ${n}`} />
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-1.5 sm:grid-cols-[1fr_96px]">
        <label>
          <span className="sr-only">Lecture {n} title</span>
          <input value={l.title} placeholder={`Lecture ${n} title`} onChange={(e) => onChange({ title: e.target.value })} className="h-11 w-full rounded-xl border-[1.5px] border-transparent bg-white px-3 text-sm font-semibold outline-none focus:border-brand" />
        </label>
        <label className="flex items-center rounded-xl bg-white pr-3 focus-within:ring-2 focus-within:ring-brand">
          <span className="sr-only">Planned minutes</span>
          <input type="number" min={15} max={240} step={15} value={l.mins} onChange={(e) => onChange({ mins: Number(e.target.value) })} className="h-11 w-full min-w-0 bg-transparent px-3 text-sm font-semibold outline-none" />
          <span className="text-xs text-muted">min</span>
        </label>
        <label className="sm:col-span-2">
          <span className="sr-only">Short description</span>
          <input value={l.desc} placeholder="Short description (optional)" onChange={(e) => onChange({ desc: e.target.value })} className="h-10 w-full rounded-xl bg-white/60 px-3 text-sm outline-none focus:bg-white" />
        </label>
      </div>
      <button onClick={onRemove} aria-label={`Remove lecture ${n}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger">
        <CloseIcon width={15} height={15} />
      </button>
    </Reorder.Item>
  );
}

function BulkAdd({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (titles: string[]) => void }) {
  const [text, setText] = useState("");
  const titles = text
    .split("\n")
    .map((t) => t.replace(/^\s*([-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
  return (
    <Dialog open={open} onClose={onClose} title="Paste a list of lectures">
      <TextArea label="One lecture per line" rows={7} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={"1. Two pointers\n2. Sliding window\n- Prefix sums"} hint="Numbers and bullets are removed for you." />
      <Button
        className="mt-4 w-full"
        disabled={!titles.length}
        onClick={() => {
          onAdd(titles);
          setText("");
        }}
      >
        Add {titles.length || ""} {titles.length === 1 ? "lecture" : "lectures"}
      </Button>
    </Dialog>
  );
}

/* ───────── Pricing ───────── */
function Pricing({ c, set }: Edit) {
  const r = (p: number) => (p ? String(p / 100) : "");
  const toP = (v: string) => Math.max(0, Math.round(Number(v.replace(/\D/g, "")) * 100));
  const range = SUGGESTED[c.category];
  const net = Math.round(c.pricePaise * (1 - COMMISSION - GATEWAY_FEE));
  const earlyErr = c.earlyPaise && c.earlyPaise >= c.pricePaise ? "Early-bird price must be lower than the base price" : undefined;
  return (
    <Panel className="space-y-4">
      <Field label="Base price" prefix="₹" inputMode="numeric" value={r(c.pricePaise)} onChange={(e) => set({ pricePaise: toP(e.target.value) })} hint="Including GST" error={c.pricePaise && c.pricePaise < 9900 ? "Minimum price is ₹99" : undefined} />
      {range && (
        <div className="rounded-2xl bg-violet-soft p-4 text-sm">
          <p className="font-bold">Suggested for {c.category}: {money(range[0])} to {money(range[1])}</p>
          <div className="relative mt-3 h-2 rounded-pill bg-white">
            <span className="absolute inset-y-0 rounded-pill bg-violet" style={{ left: "20%", right: "20%" }} />
            {c.pricePaise > 0 && (
              <motion.span
                className="absolute -top-1.5 h-5 w-5 -translate-x-1/2 rounded-full border-[3px] border-white bg-ink shadow-soft"
                animate={{ left: `${Math.min(100, Math.max(0, 20 + ((c.pricePaise - range[0]) / (range[1] - range[0])) * 60))}%` }}
                transition={{ type: "spring", stiffness: 200, damping: 20 }}
              />
            )}
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Early-bird price" optional prefix="₹" inputMode="numeric" value={r(c.earlyPaise)} onChange={(e) => set({ earlyPaise: toP(e.target.value) })} error={earlyErr} />
        <Field label="Early-bird ends" type="date" optional value={c.earlyEnds} onChange={(e) => set({ earlyEnds: e.target.value })} disabled={!c.earlyPaise} />
      </div>
      {c.pricePaise > 0 && (
        <dl className="divide-y divide-line rounded-2xl bg-white p-4 text-sm">
          <div className="flex justify-between py-2">
            <dt className="text-muted">Student pays</dt>
            <dd className="font-bold">{money(c.pricePaise)}</dd>
          </div>
          <div className="flex justify-between py-2">
            <dt className="text-muted">Platform share ({COMMISSION * 100}%) + payment fee ({GATEWAY_FEE * 100}%)</dt>
            <dd className="font-bold">−{money(c.pricePaise - net)}</dd>
          </div>
          <div className="flex justify-between py-2 text-base">
            <dt className="font-bold">You earn per student</dt>
            <dd className="font-extrabold text-success">{money(net)}</dd>
          </div>
        </dl>
      )}
    </Panel>
  );
}

/* ───────── Media: cover with crop, demo video ───────── */
function Media({ c, set }: Edit) {
  const [src, setSrc] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const isImg = c.thumb.startsWith("data:");
  const urlErr = c.demoUrl && !/^https:\/\/\S+\.\S+/.test(c.demoUrl) ? "Use a full link that starts with https://" : undefined;
  const pick = (f?: File) => {
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) return setErr("Use a PNG, JPG or WebP image");
    if (f.size > 5 * 1024 * 1024) return setErr("Keep it under 5 MB");
    setErr("");
    const r = new FileReader();
    r.onload = () => setSrc(String(r.result));
    r.readAsDataURL(f);
  };
  return (
    <div className="space-y-4">
      <Panel>
        <h2 className="font-extrabold">Cover image</h2>
        <p className="text-sm text-muted">16:9, at least 1280 × 720. Or pick a colour cover.</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
          <div className={`relative grid aspect-video place-items-center overflow-hidden rounded-3xl ${isImg ? "" : (TONE_BG[c.thumb] ?? TONE_BG.violet)}`}>
            {isImg ? (
              // eslint-disable-next-line @next/next/no-img-element -- local preview of an uploaded data URL
              <img src={c.thumb} alt="Course cover" className="h-full w-full object-cover" />
            ) : (
              <span className="px-6 text-center text-2xl font-extrabold">{c.title}</span>
            )}
          </div>
          <div className="space-y-2">
            <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-pill bg-ink px-4 text-sm font-bold text-white focus-within:ring-4 focus-within:ring-brand-soft"><Liquid />
              <UploadIcon width={16} height={16} /> Upload image
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
            {err && <p className="text-sm font-semibold text-danger">{err}</p>}
            <p className="pt-2 text-xs font-bold text-muted">Colour covers</p>
            <div className="flex gap-2">
              {Object.keys(TONE_BG).map((t) => (
                <button key={t} onClick={() => set({ thumb: t })} aria-label={`${t} cover`} aria-pressed={c.thumb === t} className={`h-11 w-11 rounded-full ${TONE_BG[t]} ${c.thumb === t ? "ring-4 ring-ink/30" : ""}`} />
              ))}
            </div>
          </div>
        </div>
      </Panel>
      <Panel className="space-y-2">
        <h2 className="font-extrabold">Demo video</h2>
        <Field label="Link to a short demo (2 to 5 minutes)" type="url" placeholder="https://" value={c.demoUrl} onChange={(e) => set({ demoUrl: e.target.value.trim() })} error={urlErr} hint="Unlisted video links work. Students see it on the course page." />
      </Panel>
      <Cropper src={src} onClose={() => setSrc(null)} onDone={(thumb) => (set({ thumb }), setSrc(null))} />
    </div>
  );
}

function Cropper({ src, onClose, onDone }: { src: string | null; onClose: () => void; onDone: (dataUrl: string) => void }) {
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const img = useRef<HTMLImageElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const apply = () => {
    const el = img.current;
    const box = frame.current;
    if (!el || !box) return;
    const W = 640;
    const H = 360;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const k = W / box.clientWidth;
    const cover = Math.max(box.clientWidth / el.naturalWidth, box.clientHeight / el.naturalHeight) * zoom;
    const w = el.naturalWidth * cover * k;
    const h = el.naturalHeight * cover * k;
    canvas.getContext("2d")!.drawImage(el, (W - w) / 2 + pos.x * k, (H - h) / 2 + pos.y * k, w, h);
    onDone(canvas.toDataURL("image/jpeg", 0.8));
  };
  return (
    <Dialog open={!!src} onClose={onClose} title="Crop your cover">
      <div ref={frame} className="relative aspect-video overflow-hidden rounded-2xl bg-ink">
        {src && (
          <motion.img
            ref={img}
            src={src}
            alt="Cover being cropped"
            drag
            dragMomentum={false}
            onDrag={(_, i) => setPos((p) => ({ x: p.x + i.delta.x, y: p.y + i.delta.y }))}
            style={{ scale: zoom }}
            className="absolute inset-0 h-full w-full cursor-grab touch-none object-cover active:cursor-grabbing"
            draggable={false}
          />
        )}
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-inset ring-white/70" />
      </div>
      <label className="mt-4 block text-sm font-semibold">
        Zoom
        <input type="range" min={1} max={3} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="mt-2 w-full accent-[var(--color-brand-deep)]" />
      </label>
      <p className="mt-1 text-xs text-muted">Drag the image to move it.</p>
      <Button className="mt-4 w-full" onClick={apply}>
        Use this cover
      </Button>
    </Dialog>
  );
}

/* ───────── Details: lists and FAQs ───────── */
export function ListEditor({ label, items, onChange, placeholder }: { label: string; items: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold">{label}</p>
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">
                {label} {i + 1}
              </span>
              <input value={it} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} placeholder={placeholder} className="h-12 w-full rounded-2xl border-[1.5px] border-line bg-white px-4 text-[15px] outline-none focus:border-brand" />
            </label>
            <button onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`Remove item ${i + 1}`} className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger">
              <CloseIcon width={15} height={15} />
            </button>
          </li>
        ))}
      </ul>
      <button onClick={() => onChange([...items, ""])} className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3 text-sm font-bold text-brand-deep hover:bg-brand-soft">
        <PlusIcon width={15} height={15} /> Add
      </button>
    </div>
  );
}

function Details({ c, set }: Edit) {
  return (
    <div className="space-y-4">
      <Panel className="space-y-5">
        <ListEditor label="What you will learn" items={c.learn} onChange={(learn) => set({ learn })} placeholder="e.g. Spot the pattern behind 150 problems" />
        <ListEditor label="Who it is for" items={c.forWho} onChange={(forWho) => set({ forWho })} placeholder="e.g. Final-year students" />
        <ListEditor label="Prerequisites" items={c.prereqs} onChange={(prereqs) => set({ prereqs })} placeholder="e.g. One programming language" />
      </Panel>
      <Panel>
        <p className="mb-2 text-sm font-semibold">FAQs</p>
        <ul className="space-y-3">
          {c.faqs.map((f, i) => (
            <li key={i} className="space-y-2 rounded-2xl bg-app p-3">
              <Field label={`Question ${i + 1}`} value={f.q} onChange={(e) => set({ faqs: c.faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) })} />
              <TextArea label="Answer" rows={2} value={f.a} onChange={(e) => set({ faqs: c.faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) })} />
              <button onClick={() => set({ faqs: c.faqs.filter((_, j) => j !== i) })} className="min-h-11 rounded-pill px-3 text-sm font-bold text-danger hover:bg-danger/10">
                Remove
              </button>
            </li>
          ))}
        </ul>
        <button onClick={() => set({ faqs: [...c.faqs, { q: "", a: "" }] })} className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3 text-sm font-bold text-brand-deep hover:bg-brand-soft">
          <PlusIcon width={15} height={15} /> Add FAQ
        </button>
      </Panel>
    </div>
  );
}

/* ───────── SEO with a live search preview ───────── */
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
function Seo({ c, set }: Edit) {
  const slugErr = c.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug) ? "Use lowercase letters, numbers and single hyphens" : undefined;
  const title = c.seoTitle || c.title;
  const desc = c.seoDesc || c.short;
  return (
    <Panel className="space-y-4">
      <div className="flex items-end gap-2">
        <Field className="min-w-0 flex-1" label="URL slug" prefix="/courses/" value={c.slug} onChange={(e) => set({ slug: e.target.value.toLowerCase() })} error={slugErr} />
        <Button variant="ghost" onClick={() => set({ slug: slugify(c.title) })}>
          From title
        </Button>
      </div>
      <Field label="Meta title" value={c.seoTitle} maxLength={70} placeholder={c.title} onChange={(e) => set({ seoTitle: e.target.value })} hint={`${title.length}/60 recommended`} />
      <TextArea label="Meta description" rows={3} maxLength={200} value={c.seoDesc} placeholder={c.short} onChange={(e) => set({ seoDesc: e.target.value })} hint={`${desc.length}/160 recommended`} />
      <div>
        <p className="mb-2 text-sm font-semibold">Search preview</p>
        <div className="rounded-2xl border-[1.5px] border-line bg-white p-4">
          <p className="truncate text-xs text-muted">yourdomain.in › courses › {c.slug || "your-course"}</p>
          <p className="mt-1 truncate text-lg font-semibold text-violet-deep">{title.length > 60 ? `${title.slice(0, 58)}…` : title || "Course title"}</p>
          <p className="mt-0.5 line-clamp-2 text-sm text-muted">{desc.length > 160 ? `${desc.slice(0, 158)}…` : desc || "Your description appears here."}</p>
        </div>
      </div>
    </Panel>
  );
}

/* ───────── Preview as student ───────── */
function PreviewDialog({ c, open, onClose }: { c: TCourse; open: boolean; onClose: () => void }) {
  const lectures = c.modules.reduce((n, m) => n + m.lectures.length, 0);
  return (
    <Dialog open={open} onClose={onClose} title="Student preview" wide>
      <div className={`relative grid aspect-[21/9] place-items-center overflow-hidden rounded-3xl ${c.thumb.startsWith("data:") ? "" : (TONE_BG[c.thumb] ?? TONE_BG.violet)}`}>
        {c.thumb.startsWith("data:") && (
          // eslint-disable-next-line @next/next/no-img-element -- local preview of an uploaded data URL
          <img src={c.thumb} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
      </div>
      <p className="mt-4 text-xs font-bold uppercase tracking-wider text-muted">
        {c.category} · {c.level} · {c.language}
      </p>
      <h3 className="mt-1 text-2xl font-extrabold">{c.title}</h3>
      <p className="mt-1 text-muted">{c.short}</p>
      <p className="mt-3 text-xl font-extrabold">
        {c.earlyPaise ? (
          <>
            {money(c.earlyPaise)} <s className="text-base font-semibold text-muted">{money(c.pricePaise)}</s>
          </>
        ) : c.pricePaise ? (
          money(c.pricePaise)
        ) : (
          "Price not set"
        )}
      </p>
      {c.learn.filter(Boolean).length > 0 && (
        <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {c.learn.filter(Boolean).map((l) => (
            <li key={l} className="flex items-start gap-2 text-sm">
              <CheckIcon width={16} height={16} className="mt-0.5 shrink-0 text-success" /> {l}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-5 text-sm font-bold">
        Syllabus · {c.modules.length} modules · {lectures} classes
      </p>
      <ol className="mt-2 space-y-1.5">
        {c.modules.map((m, i) => (
          <li key={m.id} className="rounded-2xl bg-app px-4 py-2.5 text-sm">
            <b>
              {i + 1}. {m.title}
            </b>{" "}
            <span className="text-muted">· {m.lectures.length} classes</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-center text-xs text-muted">
        This is how students see it.{" "}
        <Link href="/courses" className="font-bold underline">
          Compare with live courses
        </Link>
      </p>
    </Dialog>
  );
}
