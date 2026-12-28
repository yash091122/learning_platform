"use client";

import { Liquid } from "../liquid-glass";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { courses } from "@/lib/data";
import { courseTone, materials, type Material } from "@/lib/student";
import { ExternalIcon, EyeIcon, LockIcon, UploadIcon } from "../icons";
import { Button, Dialog, EmptyState, useToast } from "../kit";
import { Chip, CourseTag, KindIcon, SearchBox } from "./kit";
import { Glass } from "../glass";

export function MaterialList({ courseId }: { courseId?: string }) {
  const [q, setQ] = useState("");
  const [preview, setPreview] = useState<Material | null>(null);
  const toast = useToast();

  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = materials.filter((m) => (!courseId || m.courseId === courseId) && (!s || `${m.name} ${m.session}`.toLowerCase().includes(s)));
    const byCourse = new Map<string, Map<string, Material[]>>();
    for (const m of list) {
      const c = byCourse.get(m.courseId) ?? new Map<string, Material[]>();
      c.set(m.session, [...(c.get(m.session) ?? []), m]);
      byCourse.set(m.courseId, c);
    }
    return [...byCourse.entries()];
  }, [q, courseId]);

  const open = (m: Material) => {
    if (m.kind === "link") window.open(m.url, "_blank", "noopener,noreferrer");
    else setPreview(m);
  };

  return (
    <div>
      <SearchBox value={q} onChange={setQ} placeholder="Search notes, slides and links" label="Search materials" />
      {groups.length ? (
        <div className="mt-6 space-y-8">
          {groups.map(([cid, sessions], gi) => (
            <motion.section key={cid} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: gi * 0.08 }} aria-label={courses.find((c) => c.id === cid)?.title}>
              {!courseId && (
                <h2 className="mb-3 flex flex-wrap items-center gap-x-2 text-lg [&>:first-child]:shrink-0 [&>:first-child]:whitespace-nowrap font-extrabold">
                  <CourseTag id={cid} tone={courseTone(cid)} />
                  <span>{courses.find((c) => c.id === cid)?.title}</span>
                </h2>
              )}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[...sessions.entries()].map(([session, items]) => (
                  <div key={session} className="wob relative rounded-card p-4 sm:p-5">
                    <Glass most={32} />
                    <p className="text-xs font-bold uppercase tracking-wider text-muted">Class · {session}</p>
                    <ul className="mt-3 space-y-2">
                      {items.map((m) => (
                        <li key={m.id} className="flex items-center gap-3 rounded-[20px] bg-white p-2 pr-2.5">
                          <KindIcon kind={m.kind} />
                          <div className="min-w-0 flex-1">
                            <p className="flex items-center gap-2">
                              <span className="truncate font-bold">{m.name}</span>
                              {m.isNew && <Chip tone="brand">New</Chip>}
                            </p>
                            <p className="text-xs text-muted">
                              {m.kind === "link" ? "Opens in a new tab" : m.size}
                              {!m.download && m.kind !== "link" && " · View only"}
                            </p>
                          </div>
                          <button onClick={() => open(m)} aria-label={`${m.kind === "link" ? "Open" : "Preview"} ${m.name}`} className="grid h-11 w-11 place-items-center rounded-full bg-ink/5 hover:bg-ink hover:text-white"><Liquid clear />
                            {m.kind === "link" ? <ExternalIcon width={17} height={17} /> : <EyeIcon width={18} height={18} />}
                          </button>
                          {m.kind !== "link" &&
                            (m.download ? (
                              <button
                                onClick={() => toast({ tone: "success", text: `Downloading ${m.name}` })}
                                aria-label={`Download ${m.name}`}
                                className="grid h-11 w-11 place-items-center rounded-full bg-brand text-ink hover:bg-brand-deep hover:text-white"
                              ><Liquid />
                                <UploadIcon width={17} height={17} className="rotate-180" />
                              </button>
                            ) : (
                              <span title="Your tutor has turned off downloads for this file" className="grid h-11 w-11 place-items-center rounded-full text-muted">
                                <LockIcon width={16} height={16} />
                                <span className="sr-only">Download turned off by tutor</span>
                              </span>
                            ))}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </motion.section>
          ))}
        </div>
      ) : (
        <div className="mt-6">
          <EmptyState
            title={q ? "Nothing matches that" : "No materials yet"}
            body={q ? "Try the class name or a file name." : "Notes and links show up here as soon as your tutor shares them."}
            action={q ? <Button variant="dark" onClick={() => setQ("")}>Clear search</Button> : undefined}
          />
        </div>
      )}

      <Dialog open={!!preview} onClose={() => setPreview(null)} title={preview?.name ?? ""} wide>
        <AnimatePresence>{preview && <PdfPreview m={preview} />}</AnimatePresence>
      </Dialog>
    </div>
  );
}

/* In-app preview. The real file streams from storage through a short-lived signed link. */
function PdfPreview({ m }: { m: Material }) {
  const [page, setPage] = useState(1);
  const pages = 4;
  return (
    <div>
      <div className="relative aspect-[3/4] max-h-[60dvh] w-full overflow-hidden rounded-2xl bg-white shadow-soft sm:aspect-[4/3]">
        <AnimatePresence mode="wait">
          <motion.div key={page} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="absolute inset-0 p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-deep">{m.session}</p>
            <p className="mt-2 text-2xl font-extrabold">{page === 1 ? m.name : `Part ${page}`}</p>
            <div className="mt-5 space-y-2.5">
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className="block h-2.5 rounded-pill bg-ink/8" style={{ width: `${60 + ((i * 37 + page * 11) % 40)}%` }} />
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
        {!m.download && <span className="absolute right-3 top-3 rounded-pill bg-ink/80 px-2.5 py-1 text-[11px] font-bold text-white">View only</span>}
      </div>
      <div className="mt-4 flex items-center justify-between">
        <Button variant="ghost" disabled={page === 1} onClick={() => setPage(page - 1)}>
          Previous
        </Button>
        <span className="text-sm font-bold tabular-nums">
          {page} / {pages}
        </span>
        <Button variant="ghost" disabled={page === pages} onClick={() => setPage(page + 1)}>
          Next
        </Button>
      </div>
    </div>
  );
}
