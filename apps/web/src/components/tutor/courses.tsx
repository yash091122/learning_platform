"use client";

/* T-02 My courses: status, rating, students, next batch, and the actions for each. */

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { courseChecklist, type TCourse } from "@/lib/tutor";
import { BookIcon, DotsIcon, PlusIcon, StarIcon, UsersIcon } from "../icons";
import { Button, Dialog, EmptyState, Menu, useToast } from "../kit";
import { burstConfetti } from "../motion";
import { Chip, PageHead, PillTabs } from "../student/kit";
import { nextBatchOf, useTCourses } from "./course-store";
import { COURSE_CHIP, money, TONE_BG } from "./kit";
import { Glass } from "../glass";

const TABS = ["All", "Published", "Drafts", "Pending", "Archived"] as const;
const IN_TAB: Record<(typeof TABS)[number], (c: TCourse) => boolean> = {
  All: (c) => c.status !== "archived",
  Published: (c) => c.status === "published",
  Drafts: (c) => c.status === "draft" || c.status === "rejected",
  Pending: (c) => c.status === "pending",
  Archived: (c) => c.status === "archived",
};

export function TutorCourses() {
  const router = useRouter();
  const toast = useToast();
  const { list, save, create } = useTCourses();
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const [archive, setArchive] = useState<TCourse | null>(null);
  const shown = list.filter(IN_TAB[tab]);
  const counts = Object.fromEntries(
    TABS.map((t) => [t, list.filter(IN_TAB[t]).length]),
  );

  const act = (
    c: TCourse,
    a: string,
    e?: { clientX: number; clientY: number },
  ) => {
    if (a === "edit") router.push(`/tutor/courses/${c.id}/edit`);
    if (a === "preview")
      router.push(
        c.status === "published"
          ? `/courses/${c.slug}`
          : `/tutor/courses/${c.id}/edit?preview=1`,
      );
    if (a === "duplicate") {
      const copy = create(c);
      toast({ tone: "success", text: `Copied as “${copy.title}”` });
    }
    if (a === "archive") setArchive(c);
    if (a === "restore") save({ ...c, status: "draft" });
    if (a === "submit") {
      if (courseChecklist(c).some((x) => !x.ok))
        return router.push(`/tutor/courses/${c.id}/edit`);
      save({ ...c, status: "pending", reason: undefined });
      if (e) burstConfetti(e.clientX, e.clientY, 20);
      toast({
        tone: "success",
        text: "Sent for approval. We usually review within 2 working days.",
      });
    }
  };

  return (
    <>
      <PageHead
        title="My courses"
        note="Build it once, run many batches"
        action={
          <Button
            onClick={() => router.push(`/tutor/courses/${create().id}/edit`)}
          >
            <PlusIcon width={18} height={18} /> Create course
          </Button>
        }
      />
      <PillTabs
        tabs={TABS}
        value={tab}
        onChange={setTab}
        label="Course status"
        counts={counts}
        className="mb-5"
      />
      {shown.length ? (
        <motion.ul
          layout
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          <AnimatePresence initial={false}>
            {shown.map((c, i) => (
              <motion.li
                key={c.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                <CourseCard c={c} onAct={act} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      ) : (
        <EmptyState
          title="Nothing here yet"
          body="Courses you create show up here. Start with a title; you can finish the rest later."
          action={
            <Button
              onClick={() => router.push(`/tutor/courses/${create().id}/edit`)}
            >
              Create course
            </Button>
          }
        />
      )}

      <Dialog
        open={!!archive}
        onClose={() => setArchive(null)}
        title="Archive this course?"
      >
        <p className="text-muted">
          It disappears from the catalog. Students already enrolled keep their
          access, recordings and certificates. You can restore it later.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setArchive(null)}>
            Keep it
          </Button>
          <Button
            variant="dark"
            onClick={() => {
              const c = archive!;
              save({ ...c, status: "archived" });
              setArchive(null);
              toast({
                tone: "success",
                text: "Course archived",
                action: { label: "Undo", run: () => save(c) },
              });
            }}
          >
            Archive
          </Button>
        </div>
      </Dialog>
    </>
  );
}

function CourseCard({
  c,
  onAct,
}: {
  c: TCourse;
  onAct: (
    c: TCourse,
    a: string,
    e?: { clientX: number; clientY: number },
  ) => void;
}) {
  const [tone, label] = COURSE_CHIP[c.status];
  const batch = nextBatchOf(c.id);
  const missing = courseChecklist(c).filter((x) => !x.ok).length;
  const actions = [
    ["edit", "Edit"],
    ["preview", "Preview"],
    ["duplicate", "Duplicate"],
    c.status === "archived"
      ? ["restore", "Restore as draft"]
      : ["archive", "Archive"],
  ];

  return (
    <div className="wob relative h-full">
      <Glass most={32} />
      <article className="relative flex h-full flex-col overflow-hidden rounded-card">
        <div
          className={`relative h-28 ${c.thumb.startsWith("data:") ? "bg-ink text-white" : (TONE_BG[c.thumb] ?? TONE_BG.violet)}`}
        >
          {c.thumb.startsWith("data:") && (
            // eslint-disable-next-line @next/next/no-img-element -- cover uploaded in the editor (data URL)
            <img
              src={c.thumb}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <motion.span
            aria-hidden
            className="absolute -bottom-10 -right-6 h-36 w-36 rounded-full bg-white/15"
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 5, repeat: Infinity }}
          />
          <BookIcon
            width={30}
            height={30}
            className="absolute left-5 top-5 opacity-80"
          />
          <span className="absolute bottom-3 left-5 grid rounded-pill bg-white">
            <Chip tone={tone}>{label}</Chip>
          </span>
          <div className="absolute right-3 top-3">
            <Menu
              label={`Actions for ${c.title}`}
              items={actions.map(([a, l]) => ({
                label: l,
                onSelect: () => onAct(c, a),
                danger: a === "archive",
              }))}
              trigger={<DotsIcon width={18} height={18} />}
              className="grid h-11 w-11 place-items-center rounded-full bg-white/80 text-ink hover:bg-white"
            />
          </div>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <h2 className="text-lg font-extrabold leading-tight">{c.title}</h2>
          <p className="mt-1 line-clamp-2 text-sm text-muted">
            {c.short || "No description yet"}
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {c.rating > 0 && (
              <span className="inline-flex items-center gap-1 font-bold">
                <StarIcon width={14} height={14} className="text-warning" />{" "}
                {c.rating}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-muted">
              <UsersIcon width={14} height={14} />{" "}
              {c.students.toLocaleString("en-IN")} students
            </span>
            {c.pricePaise > 0 && (
              <span className="font-bold">{money(c.pricePaise)}</span>
            )}
          </p>
          {batch && (
            <p className="mt-1 text-sm text-muted">Next batch: {batch.name}</p>
          )}
  
          {c.status === "rejected" && c.reason && (
            <div className="mt-3 rounded-2xl border-[1.5px] border-danger/30 bg-danger/5 p-3 text-sm">
              <p className="font-bold text-danger">
                Feedback from the review team
              </p>
              <p className="mt-1 text-ink/80">{c.reason}</p>
            </div>
          )}
          {c.status === "pending" && (
            <p className="mt-3 rounded-2xl bg-butter/40 p-3 text-sm">
              In review. You can keep editing; we review the latest version.
            </p>
          )}
  
          <div className="mt-auto flex flex-wrap gap-2 pt-4">
            <Link
              href={`/tutor/courses/${c.id}/edit`}
              className="inline-flex min-h-11 items-center rounded-pill bg-ink px-5 text-sm font-bold text-white"
            ><Liquid />
              Edit
            </Link>
            {(c.status === "draft" || c.status === "rejected") && (
              <button
                onClick={(e) => onAct(c, "submit", e)}
                className="inline-flex min-h-11 items-center rounded-pill bg-press px-5 text-sm font-bold text-white"
              ><Liquid />
                {missing
                  ? `${missing} ${missing === 1 ? "step" : "steps"} left`
                  : c.status === "rejected"
                    ? "Resubmit"
                    : "Submit for approval"}
              </button>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
