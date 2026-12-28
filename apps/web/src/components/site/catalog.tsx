"use client";

/* The catalog: search, a row of topics, and the course cards. The rest of the filters wait in a sheet.
   Everything chosen is kept in the address, so a link opens the same list. */
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { activeCourses, CATEGORIES, type Category, type Course } from "@/lib/catalog";
import { CloseIcon, FilterIcon, SearchIcon } from "../icons";
import { Button, Dialog, EmptyState, Field, TextArea, useToast } from "../kit";
import { CourseCardSkeleton } from "../course-card";
import { CourseTile } from "./course-tile";

const PAGE = 24;
const PRICES = [
  { id: "u3", label: "Under ₹3,000", test: (p: number) => p < 300000 },
  { id: "3-5", label: "₹3,000 – ₹5,000", test: (p: number) => p >= 300000 && p <= 500000 },
  { id: "5p", label: "Above ₹5,000", test: (p: number) => p > 500000 },
];
const SORTS: { id: string; label: string; by: (a: Course, b: Course) => number }[] = [
  { id: "relevance", label: "Most relevant", by: (a, b) => b.students * b.rating - a.students * a.rating },
  { id: "rating", label: "Top rated", by: (a, b) => b.rating - a.rating },
  { id: "price-asc", label: "Lowest price", by: (a, b) => a.pricePaise - b.pricePaise },
  { id: "price-desc", label: "Highest price", by: (a, b) => b.pricePaise - a.pricePaise },
  { id: "start", label: "Starts soonest", by: (a, b) => firstStart(a).localeCompare(firstStart(b)) },
];

/* "2027-01" → "Jan 2027" */
const monthLabel = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}`;
};
const MONTHS = [...new Set(activeCourses.flatMap((c) => c.batches.map((b) => b.start.slice(0, 7))))].sort();
const firstStart = (c: Course) => c.batches.filter((b) => b.seatsLeft > 0).map((b) => b.start).sort()[0] ?? "9999";

type Key = "price" | "level" | "lang" | "start";
const same = (v: string) => ({ id: v, label: v });
const FILTERS: { key: Key; title: string; options: { id: string; label: string }[]; test: (c: Course, v: string) => boolean }[] = [
  { key: "price", title: "Price", options: PRICES, test: (c, v) => PRICES.find((p) => p.id === v)?.test(c.pricePaise) ?? true },
  { key: "level", title: "Level", options: ["Beginner", "Intermediate", "Advanced"].map(same), test: (c, v) => c.level === v },
  { key: "lang", title: "Language", options: ["English", "Hinglish", "Hindi"].map(same), test: (c, v) => c.language === v },
  { key: "start", title: "Starts in", options: MONTHS.map((id) => ({ id, label: monthLabel(id) })), test: (c, v) => c.batches.some((b) => b.start.startsWith(v)) },
];

export function Catalog() {
  const params = useSearchParams();
  const pathname = usePathname();
  const [sheet, setSheet] = useState(false);
  const [request, setRequest] = useState(false);

  const q = params.get("q") ?? "";
  const topic = params.get("category");
  const sort = SORTS.find((s) => s.id === params.get("sort")) ?? SORTS[0];
  const shown = Number(params.get("n")) || PAGE;

  /* The list is all here, so the address changes without asking the server. */
  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries({ n: null, ...patch })) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    window.history.replaceState(null, "", next.size ? `${pathname}?${next}` : pathname);
  };
  const reset = () => window.history.replaceState(null, "", pathname);

  const words = q.trim().toLowerCase();
  const on = FILTERS.flatMap((f) => {
    const v = params.get(f.key);
    const option = f.options.find((o) => o.id === v);
    return option ? [{ ...f, ...option }] : [];
  });
  const results = activeCourses
    .filter(
      (c) =>
        (!words || `${c.title} ${c.short} ${c.category} ${c.learn.join(" ")}`.toLowerCase().includes(words)) &&
        (!topic || c.category === topic) &&
        on.every((f) => f.test(c, f.id)),
    )
    .sort(sort.by);
  const visible = results.slice(0, shown);
  const clearFilters = () => update({ sort: null, ...Object.fromEntries(FILTERS.map((f) => [f.key, null])) });

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 150, damping: 20, delay: 0.25 }}
        className="relative mx-auto mt-7 flex h-16 max-w-xl items-center rounded-pill bg-white pr-2 shadow-soft transition-shadow focus-within:ring-2 focus-within:ring-brand sm:mt-9"
      >
        <SearchBox q={q} onSearch={(v) => update({ q: v || null })} />
        <button
          onClick={() => setSheet(true)}
          aria-label={on.length ? `Filters, ${on.length} on` : "Filters"}
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-pill bg-brand-soft px-4 text-[15px] font-semibold transition-colors hover:bg-blush"
        >
          <FilterIcon width={18} height={18} />
          <span className="max-sm:sr-only">Filters</span>
          {!!on.length && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-press px-1 text-xs text-white">{on.length}</span>}
        </button>
      </motion.div>

      <Topics value={topic} onPick={(category) => update({ category })} />

      <section aria-labelledby="results" className="mt-6 sm:mt-8">
        <div className={words || on.length ? "mb-4 flex min-h-11 flex-wrap items-center gap-2" : "sr-only"}>
          <h2 id="results" aria-live="polite" className="mr-2 font-sans! text-base font-semibold! tracking-normal! text-muted">
            {results.length} {results.length === 1 ? "course" : "courses"}
            {q ? ` for “${q}”` : ", all live"}
          </h2>
          <AnimatePresence initial={false} mode="popLayout">
            {on.map((f) => (
              <motion.button
                key={f.key}
                layout
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                onClick={() => update({ [f.key]: null })}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-pill bg-white pl-4 pr-3 text-sm font-semibold transition-colors hover:bg-blush"
                aria-label={`Remove filter ${f.label}`}
              >
                {f.label} <CloseIcon width={14} height={14} />
              </motion.button>
            ))}
          </AnimatePresence>
        </div>

        {results.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:gap-5 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {visible.map((c, i) => (
                <motion.li
                  key={c.slug}
                  layout="position"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.18 } }}
                  transition={{ type: "spring", stiffness: 190, damping: 24 }}
                >
                  {/* the rise is a box of its own: a card that comes back while it is leaving would miss it */}
                  <motion.div
                    className="h-full"
                    initial={{ opacity: 0, y: 56 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ type: "spring", stiffness: 150, damping: 21, delay: (i % 4) * 0.06 }}
                  >
                    <CourseTile course={c} />
                  </motion.div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <div className="mt-4">
            <EmptyState
              title="No courses match that"
              body="Try fewer filters, or tell us what you were hoping to find. We read every request."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Button onClick={reset}>Show all courses</Button>
                  <Button variant="ghost" onClick={() => setRequest(true)}>
                    Request a course
                  </Button>
                </div>
              }
            />
          </div>
        )}
        {results.length > shown && (
          <div className="mt-10 flex justify-center">
            <Button variant="ghost" onClick={() => update({ n: String(shown + PAGE) })}>
              Load more ({results.length - shown} left)
            </Button>
          </div>
        )}
      </section>

      <Dialog open={sheet} onClose={() => setSheet(false)} title="Filters">
        <Group title="Sort by">
          {SORTS.map((s) => (
            <Opt key={s.id} on={sort === s} onClick={() => update({ sort: s === SORTS[0] ? null : s.id })}>
              {s.label}
            </Opt>
          ))}
        </Group>
        {FILTERS.map((f) => (
          <Group key={f.key} title={f.title}>
            {f.options.map((o) => {
              const chosen = params.get(f.key) === o.id;
              return (
                <Opt key={o.id} on={chosen} onClick={() => update({ [f.key]: chosen ? null : o.id })}>
                  {o.label}
                </Opt>
              );
            })}
          </Group>
        ))}
        <div className="sticky bottom-0 -mx-5 mt-4 flex gap-3 bg-app px-5 pt-3 sm:mx-0 sm:px-0">
          <Button variant="ghost" className="flex-1" onClick={clearFilters}>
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

/** Searches while you type. */
function SearchBox({ q, onSearch }: { q: string; onSearch: (v: string) => void }) {
  const [text, setText] = useState(q);
  const [seen, setSeen] = useState(q);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // changed from outside: the header's search, or "Show all courses"
  if (q !== seen) {
    setSeen(q);
    if (!text.trim().startsWith(q) || !q) setText(q);
  }
  return (
    <label className="relative h-full min-w-0 flex-1">
      <span className="sr-only">Search courses</span>
      <SearchIcon width={20} height={20} className="pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={text}
        enterKeyHint="search"
        onChange={(e) => {
          const v = e.target.value;
          setText(v);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => onSearch(v.trim()), 200);
        }}
        placeholder="Search a topic, like graphs or SQL"
        className="h-full w-full truncate rounded-pill bg-transparent pl-14 pr-3 text-base shadow-none! outline-none! placeholder:text-muted"
      />
    </label>
  );
}

/* ───────── Topics: one quiet row; the dark pill slides to the chosen one ───────── */
export function Topics({ value, onPick }: { value: string | null; onPick: (c: Category | null) => void }) {
  return (
    <motion.div
      role="group"
      aria-label="Topics"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 150, damping: 20, delay: 0.35 }}
      className="-mx-5 mt-6 flex gap-1 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0"
    >
      {[null, ...CATEGORIES].map((c) => {
        const on = value === c;
        return (
          <button key={c ?? "all"} aria-pressed={on} onClick={() => onPick(on ? null : c)} className={`relative min-h-11 shrink-0 rounded-pill px-4 text-sm font-semibold transition-colors duration-300 ${on ? "text-white" : "text-muted hover:text-ink"}`}>
            {on && <motion.span layoutId="topic" transition={{ type: "spring", stiffness: 300, damping: 30 }} className="absolute inset-0 rounded-pill bg-ink" />}
            <span className="relative">{c ?? "All"}</span>
          </button>
        );
      })}
    </motion.div>
  );
}

/* ───────── The filter sheet ───────── */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="py-3 first:pt-0">
      <legend className="mb-2 text-sm font-semibold text-muted">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}
function Opt({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-11 rounded-pill px-4 text-sm font-semibold transition-colors ${on ? "bg-ink text-white" : "bg-brand-soft hover:bg-blush"}`}
    >
      {children}
    </button>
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
      <div className="skeleton mx-auto mt-7 h-16 max-w-xl rounded-pill sm:mt-9" />
      <div className="mt-6 h-11" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:gap-5 xl:grid-cols-4">
        {[0, 1, 2].map((i) => (
          <CourseCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
