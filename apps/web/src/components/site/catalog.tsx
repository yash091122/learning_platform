"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState, type ReactNode } from "react";
import { activeCourses, CATEGORIES, TUTORS, type Course } from "@/lib/catalog";
import { CloseIcon, FilterIcon, SearchIcon, StarIcon } from "../icons";
import { Button, Dialog, EmptyState, Field, TextArea, useToast } from "../kit";
import { CourseTile, CourseTileSkeleton } from "./course-tile";

const PAGE = 12;
const PRICES = [
  { id: "u3", label: "Under ₹3,000", test: (p: number) => p < 300000 },
  { id: "3-5", label: "₹3,000 – ₹5,000", test: (p: number) => p >= 300000 && p <= 500000 },
  { id: "5p", label: "Above ₹5,000", test: (p: number) => p > 500000 },
];
const RATINGS = [
  { id: "4.8", label: "4.8 and up" },
  { id: "4.5", label: "4.5 and up" },
];
const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const LANGS = ["English", "Hinglish", "Hindi"];
const SORTS = [
  { id: "relevance", label: "Most relevant" },
  { id: "rating", label: "Top rated" },
  { id: "price-asc", label: "Lowest price" },
  { id: "price-desc", label: "Highest price" },
  { id: "start", label: "Starts soonest" },
];

/* "2027-01" → "Jan 2027" */
const monthLabel = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}`;
};
const MONTHS = [...new Set(activeCourses.flatMap((c) => c.batches.map((b) => b.start.slice(0, 7))))].sort();
const firstStart = (c: Course) => c.batches.filter((b) => b.seatsLeft > 0).map((b) => b.start).sort()[0] ?? "9999";

type Key = "category" | "price" | "rating" | "level" | "lang" | "start" | "tutor";
const MULTI: Key[] = ["category", "level", "lang"];

export function Catalog() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [sheet, setSheet] = useState(false);
  const [request, setRequest] = useState(false);

  const q = params.get("q") ?? "";
  const sort = params.get("sort") ?? "relevance";
  const shown = Number(params.get("n") ?? PAGE);
  const list = (k: Key) => (params.get(k) ?? "").split(",").filter(Boolean);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!("n" in patch)) next.delete("n");
    const s = next.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };
  const toggle = (k: Key, v: string) => {
    if (!MULTI.includes(k)) return update({ [k]: params.get(k) === v ? null : v });
    const cur = list(k);
    update({ [k]: (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]).join(",") || null });
  };

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    const cats = list("category");
    const levels = list("level");
    const langs = list("lang");
    const price = PRICES.find((p) => p.id === params.get("price"));
    const rating = Number(params.get("rating") ?? 0);
    const start = params.get("start");
    const tutor = params.get("tutor");
    const out = activeCourses.filter(
      (c) =>
        (!s || `${c.title} ${c.short} ${c.category} ${c.learn.join(" ")}`.toLowerCase().includes(s)) &&
        (!cats.length || cats.includes(c.category)) &&
        (!levels.length || levels.includes(c.level)) &&
        (!langs.length || langs.includes(c.language)) &&
        (!price || price.test(c.pricePaise)) &&
        c.rating >= rating &&
        (!start || c.batches.some((b) => b.start.startsWith(start))) &&
        (!tutor || c.tutor === tutor),
    );
    const by: Record<string, (a: Course, b: Course) => number> = {
      rating: (a, b) => b.rating - a.rating,
      "price-asc": (a, b) => a.pricePaise - b.pricePaise,
      "price-desc": (a, b) => b.pricePaise - a.pricePaise,
      start: (a, b) => firstStart(a).localeCompare(firstStart(b)),
      relevance: (a, b) => b.students * b.rating - a.students * a.rating,
    };
    return out.sort(by[sort] ?? by.relevance);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  /* active chips */
  const chips: { k: Key; v: string; label: string }[] = [
    ...list("category").map((v) => ({ k: "category" as Key, v, label: v })),
    ...list("level").map((v) => ({ k: "level" as Key, v, label: v })),
    ...list("lang").map((v) => ({ k: "lang" as Key, v, label: v })),
    ...(params.get("price") ? [{ k: "price" as Key, v: params.get("price")!, label: PRICES.find((p) => p.id === params.get("price"))?.label ?? "" }] : []),
    ...(params.get("rating") ? [{ k: "rating" as Key, v: params.get("rating")!, label: `Rated ${params.get("rating")}+` }] : []),
    ...(params.get("start") ? [{ k: "start" as Key, v: params.get("start")!, label: `Starts ${monthLabel(params.get("start")!)}` }] : []),
    ...(params.get("tutor") ? [{ k: "tutor" as Key, v: params.get("tutor")!, label: TUTORS.find((t) => t.slug === params.get("tutor"))?.name ?? "" }] : []),
  ];
  const clearAll = () => router.replace(q ? `${pathname}?q=${encodeURIComponent(q)}` : pathname, { scroll: false });

  const filters = <Filters list={list} get={(k) => params.get(k)} toggle={toggle} />;

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      {/* search + sort row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search courses</span>
          <SearchIcon width={20} height={20} className="pointer-events-none absolute left-5 top-1/2 z-10 -translate-y-1/2 text-muted" />
          <input
            type="search"
            defaultValue={q}
            key={q}
            onKeyDown={(e) => e.key === "Enter" && update({ q: e.currentTarget.value.trim() || null })}
            onBlur={(e) => e.currentTarget.value.trim() !== q && update({ q: e.currentTarget.value.trim() || null })}
            placeholder="Search a topic, like graphs or SQL"
            className="h-14 w-full rounded-pill border-[1.5px] border-white bg-white/85 pl-13 pr-5 text-base font-medium shadow-[0_14px_30px_-22px_rgb(43_45_51/0.5)] outline-none backdrop-blur placeholder:text-muted/80 focus:border-brand"
          />
        </label>
        <div className="flex gap-2">
          <button
            onClick={() => setSheet(true)}
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-pill bg-ink px-5 font-bold text-white lg:hidden"
          >
            <FilterIcon width={18} height={18} /> Filters
            {!!chips.length && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-brand px-1 text-xs text-ink">{chips.length}</span>}
          </button>
          <label className="relative min-w-0 flex-1 sm:flex-none">
            <span className="sr-only">Sort by</span>
            <select
              value={sort}
              onChange={(e) => update({ sort: e.target.value === "relevance" ? null : e.target.value })}
              className="h-12 w-full appearance-none rounded-pill border-[1.5px] border-ink/15 bg-white/80 pl-5 pr-10 text-[15px] font-bold outline-none focus:border-brand sm:w-56"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs">
              ▼
            </span>
          </label>
        </div>
      </div>

      {/* quick category chips */}
      <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Quick topic filters">
        {CATEGORIES.map((c) => {
          const on = list("category").includes(c);
          return (
            <motion.button
              key={c}
              whileTap={{ scale: 0.94 }}
              onClick={() => toggle("category", c)}
              aria-pressed={on}
              className={`relative min-h-11 shrink-0 rounded-pill px-4 text-sm font-bold transition-colors ${on ? "text-white" : "bg-white/70 text-ink hover:bg-white"}`}
            >
              {on && <motion.span layoutId={`qc-${c}`} className="absolute inset-0 rounded-pill bg-ink" />}
              <span className="relative">{c}</span>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-28 rounded-[28px] border-[1.5px] border-white bg-white/70 p-5 backdrop-blur">{filters}</div>
        </aside>

        <section aria-live="polite" aria-label="Results">
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-2 text-sm font-semibold text-muted">
              {results.length} {results.length === 1 ? "course" : "courses"}
              {q && (
                <>
                  {" "}
                  for “<span className="text-ink">{q}</span>”
                </>
              )}
            </p>
            <AnimatePresence initial={false}>
              {chips.map((c) => (
                <motion.button
                  key={`${c.k}-${c.v}`}
                  layout
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  onClick={() => toggle(c.k, c.v)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-pill bg-brand-soft py-1 pl-3 pr-2 text-sm font-bold text-ink hover:bg-brand"
                  aria-label={`Remove filter ${c.label}`}
                >
                  {c.label} <CloseIcon width={14} height={14} />
                </motion.button>
              ))}
            </AnimatePresence>
            {!!chips.length && (
              <button onClick={clearAll} className="min-h-9 px-2 text-sm font-bold text-brand-deep hover:underline">
                Clear all
              </button>
            )}
          </div>

          {results.length ? (
            <>
              <motion.ul layout className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {results.slice(0, shown).map((c, i) => (
                    <motion.li
                      key={c.slug}
                      layout
                      initial={{ opacity: 0, y: 30, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ type: "spring", stiffness: 220, damping: 24, delay: Math.min(i, 6) * 0.04 }}
                    >
                      <CourseTile course={c} index={i} />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </motion.ul>
              {results.length > shown && (
                <div className="mt-10 flex justify-center">
                  <Button variant="ghost" onClick={() => update({ n: String(shown + PAGE) })}>
                    Load more ({results.length - shown} left)
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="mt-6">
              <EmptyState
                title="No courses match that"
                body="Try fewer filters, or tell us what you were hoping to find. We read every request."
                action={
                  <div className="flex flex-wrap justify-center gap-3">
                    <Button variant="dark" onClick={() => router.replace(pathname, { scroll: false })}>
                      Clear filters
                    </Button>
                    <Button variant="ghost" onClick={() => setRequest(true)}>
                      Request a course
                    </Button>
                  </div>
                }
              />
            </div>
          )}
        </section>
      </div>

      <Dialog open={sheet} onClose={() => setSheet(false)} title="Filters">
        {filters}
        <div className="sticky bottom-0 -mx-5 mt-6 flex gap-3 bg-app px-5 pt-3">
          <Button variant="ghost" className="flex-1" onClick={clearAll}>
            Clear all
          </Button>
          <Button className="flex-1" onClick={() => setSheet(false)}>
            Show {results.length}
          </Button>
        </div>
      </Dialog>
      <RequestCourse open={request} onClose={() => setRequest(false)} topic={q} />
    </div>
  );
}

/* ───────── filter groups (shared by panel and sheet) ───────── */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-line/80 py-4 first:pt-0 last:border-0 last:pb-0">
      <legend className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-muted">{title}</legend>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </fieldset>
  );
}
function Opt({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-10 rounded-pill border-[1.5px] px-3.5 text-sm font-semibold transition-colors ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"}`}
    >
      {children}
    </button>
  );
}

function Filters({ list, get, toggle }: { list: (k: Key) => string[]; get: (k: Key) => string | null; toggle: (k: Key, v: string) => void }) {
  return (
    <div>
      <Group title="Topic">
        {CATEGORIES.map((c) => (
          <Opt key={c} on={list("category").includes(c)} onClick={() => toggle("category", c)}>
            {c}
          </Opt>
        ))}
      </Group>
      <Group title="Price">
        {PRICES.map((p) => (
          <Opt key={p.id} on={get("price") === p.id} onClick={() => toggle("price", p.id)}>
            {p.label}
          </Opt>
        ))}
      </Group>
      <Group title="Rating">
        {RATINGS.map((r) => (
          <Opt key={r.id} on={get("rating") === r.id} onClick={() => toggle("rating", r.id)}>
            <StarIcon width={14} height={14} className="-mt-0.5 mr-1 inline text-warning" />
            {r.label}
          </Opt>
        ))}
      </Group>
      <Group title="Level">
        {LEVELS.map((l) => (
          <Opt key={l} on={list("level").includes(l)} onClick={() => toggle("level", l)}>
            {l}
          </Opt>
        ))}
      </Group>
      <Group title="Language">
        {LANGS.map((l) => (
          <Opt key={l} on={list("lang").includes(l)} onClick={() => toggle("lang", l)}>
            {l}
          </Opt>
        ))}
      </Group>
      <Group title="Starts in">
        {MONTHS.map((m) => (
          <Opt key={m} on={get("start") === m} onClick={() => toggle("start", m)}>
            {monthLabel(m)}
          </Opt>
        ))}
      </Group>
      <Group title="Tutor">
        {TUTORS.filter((t) => t.approved).map((t) => (
          <Opt key={t.slug} on={get("tutor") === t.slug} onClick={() => toggle("tutor", t.slug)}>
            {t.name}
          </Opt>
        ))}
      </Group>
    </div>
  );
}

function RequestCourse({ open, onClose, topic }: { open: boolean; onClose: () => void; topic: string }) {
  const toast = useToast();
  const [error, setError] = useState("");
  return (
    <Dialog open={open} onClose={onClose} title="Request a course">
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          if (!/^\S+@\S+\.\S+$/.test(String(f.get("email")))) return setError("Enter a valid email so we can reply");
          setError("");
          onClose();
          toast({ tone: "success", text: "Thanks! We will email you if we add it." });
        }}
      >
        <TextArea label="What would you like to learn?" name="topic" defaultValue={topic} required placeholder="For example: a short course on SQL for analyst roles" />
        <Field label="Your email" name="email" type="email" error={error} autoComplete="email" />
        <Button type="submit" className="w-full">
          Send request
        </Button>
      </form>
    </Dialog>
  );
}

export function CatalogSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8" aria-busy="true" aria-label="Loading courses">
      <div className="skeleton h-14 rounded-pill" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <CourseTileSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
