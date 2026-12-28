"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { activeCourses, coursesByTutor, TUTORS, type Category, type Tutor } from "@/lib/catalog";
import { SearchIcon, StarIcon } from "../icons";
import { PosterCard, PosterFoot } from "../course-card";
import { Button, EmptyState } from "../kit";
import { Topics } from "./catalog";

/** The course that lends a tutor's poster its 3D object: their own, in the subject shown if they have one. */
const objectOf = (t: Tutor, subject: Category) => {
  const own = coursesByTutor(t.slug);
  return (own.find((c) => c.category === subject) ?? own[0] ?? activeCourses[0]).slug;
};

/** A tutor's poster: with `quote` the picture on their own page, else the card that leads there, in the colour of `subject`. */
export function TutorPoster({ tutor: t, subject = t.subjects[0], quote }: { tutor: Tutor; subject?: Category; quote?: boolean }) {
  return (
    <PosterCard
      category={subject}
      href={quote ? undefined : `/tutors/${t.slug}`}
      who={`/tutors/${t.slug}.webp`}
      alt={quote ? t.name : ""}
      object={objectOf(t, subject)}
      says={[subject === "Company-specific" ? "Companies" : subject === "HR & Behavioral" ? "HR rounds" : subject, `${t.years} years teaching`]}
      className="tutor-card"
    >
      {quote ? (
        <p className="relative my-auto px-2 py-3 text-balance text-center font-hand text-2xl leading-tight">“{t.headline}”</p>
      ) : (
        <PosterFoot
          title={t.name}
          meta={t.headline}
          figure={
            <span className="inline-flex items-center gap-1">
              <StarIcon width={16} height={16} aria-hidden />
              <span className="sr-only">Rated </span>
              {t.rating}
            </span>
          }
          action="View profile"
        />
      )}
    </PosterCard>
  );
}

export function TutorDirectory() {
  const [q, setQ] = useState("");
  const [subject, setSubject] = useState<Category | null>(null);
  const list = TUTORS.filter(
    (t) => t.approved && (!subject || t.subjects.includes(subject)) && t.name.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <motion.label
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 150, damping: 20, delay: 0.25 }}
        className="relative mx-auto mt-7 flex h-16 max-w-xl items-center rounded-pill bg-white shadow-soft transition-shadow focus-within:ring-2 focus-within:ring-brand sm:mt-9"
      >
        <span className="sr-only">Search tutors by name</span>
        <SearchIcon width={20} height={20} className="pointer-events-none absolute left-6 text-muted" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" className="h-full w-full rounded-pill bg-transparent pl-14 pr-6 font-medium outline-none" />
      </motion.label>

      <Topics value={subject} onPick={setSubject} />

      {list.length ? (
        <ul className="mx-auto mt-6 grid max-w-[60rem] gap-4 sm:mt-8 sm:grid-cols-2 md:grid-cols-3 lg:gap-5">
          <AnimatePresence mode="popLayout">
            {list.map((t, i) => (
              <motion.li
                key={t.slug}
                layout="position"
                initial={{ opacity: 0, y: 56 }}
                animate={{ opacity: 1, y: 0, transition: { type: "spring", stiffness: 150, damping: 21, delay: (i % 3) * 0.06 } }}
                exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.18 } }}
                transition={{ type: "spring", stiffness: 190, damping: 24 }}
              >
                <TutorPoster tutor={t} subject={subject ?? undefined} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <div className="mt-10">
          <EmptyState
            title="No tutors match"
            body="Try another name or subject."
            action={
              <Button
                variant="dark"
                onClick={() => {
                  setQ("");
                  setSubject(null);
                }}
              >
                Show all tutors
              </Button>
            }
          />
        </div>
      )}
    </div>
  );
}
