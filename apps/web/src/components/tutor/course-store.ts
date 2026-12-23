"use client";

/* Tutor courses = server list + local edits (until the API exists). */

import { tutorCourses, tutorBatches, type TBatch, type TCourse, type TSession } from "@/lib/tutor";
import { useStored } from "@/lib/use-now";

export function useTCourses() {
  const [local, setLocal, ready] = useStored<Record<string, TCourse>>("tutor-courses", {});
  const base = tutorCourses.map((c) => local[c.id] ?? c);
  const added = Object.values(local).filter((c) => !tutorCourses.some((b) => b.id === c.id));
  const list = [...added, ...base];
  const save = (c: TCourse) => setLocal((l) => ({ ...l, [c.id]: { ...c, updated: "Just now" } }));
  const create = (from?: TCourse): TCourse => {
    const id = `tc-${Math.random().toString(36).slice(2, 8)}`;
    const c: TCourse = from
      ? { ...from, id, title: `${from.title} (copy)`, status: "draft", students: 0, rating: 0, slug: from.slug ? `${from.slug}-copy` : "", reason: undefined }
      : { ...tutorCourses[2], id, title: "Untitled course", short: "", tags: [], status: "draft", pricePaise: 0, modules: [], learn: [], slug: "", seoTitle: "", seoDesc: "", reason: undefined, thumb: "violet" };
    save(c);
    return c;
  };
  return { list, save, create, ready, get: (id: string) => list.find((c) => c.id === id) };
}

export const nextBatchOf = (courseId: string) => tutorBatches.find((b) => b.courseId === courseId && (b.status === "upcoming" || b.status === "ongoing"));

/* Batches = server list + batches made in the creator + local status changes */
export function useTBatches() {
  const [local, setLocal, ready] = useStored<Record<string, TBatch>>("tutor-batches", {});
  const base = tutorBatches.map((b) => local[b.id] ?? b);
  const added = Object.values(local).filter((b) => !tutorBatches.some((x) => x.id === b.id));
  const list = [...added, ...base];
  const save = (b: TBatch) => setLocal((l) => ({ ...l, [b.id]: b }));
  return { list, save, ready, get: (id: string) => list.find((b) => b.id === id) };
}

/* Reschedules, cancellations and topic edits made from the batch page */
export type SessionEdit = Partial<Pick<TSession, "topic" | "day" | "time" | "status">> & { reason?: string; moved?: boolean };
export function useSessionEdits() {
  const [edits, setEdits] = useStored<Record<string, SessionEdit>>("tutor-session-edits", {});
  const apply = (s: TSession): TSession & SessionEdit => ({ ...s, ...edits[s.id] });
  const edit = (id: string, e: SessionEdit) => setEdits((x) => ({ ...x, [id]: { ...x[id], ...e } }));
  return { apply, edit };
}
