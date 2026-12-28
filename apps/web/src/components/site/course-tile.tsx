"use client";

import type { Category, Course } from "@/lib/catalog";
import { rupees, shortDate } from "@/lib/site";
import { BrainIcon, ChatIcon, CodeIcon, FileIcon, ServerIcon, TargetIcon } from "../icons";
import { CourseCard } from "../course-card";

export const COURSE_ICONS = { code: CodeIcon, brain: BrainIcon, server: ServerIcon, chat: ChatIcon, file: FileIcon, target: TargetIcon };

/* The landing's drawing for each kind of course */
const COURSE_ART = { code: "code", brain: "calculator", server: "gear", chat: "chat", file: "clipboard", target: "briefcase" } as const;

/* and for each topic: system design shares its icon with core CS, so it has a drawing of its own */
export const TOPIC_ART: Record<Category, string> = { DSA: "code", Aptitude: "calculator", "Core CS": "gear", "System Design": "cloud", "HR & Behavioral": "chat", Resume: "clipboard", "Company-specific": "briefcase" };

/** A student's course can have a topic of its own; then its icon decides. */
export const artOf = (c: { category: string; icon: Course["icon"] }) => TOPIC_ART[c.category as Category] ?? COURSE_ART[c.icon];

/* The cover in the colour of the course: pale, running into its neighbour in the corner, with a light behind the drawing. */
export const COVER =
  "bg-[radial-gradient(circle_at_24%_60%,rgb(255_255_255/0.75),transparent_42%),radial-gradient(circle_at_100%_110%,var(--hue-glow),transparent_58%),linear-gradient(125deg,var(--hue-base),var(--hue-soft)_48%,var(--hue-main))]";

/** A course on the public lists. */
export function CourseTile({ course: c }: { course: Course }) {
  const next = c.batches.find((b) => b.seatsLeft > 0);
  return <CourseCard cover={c.slug} category={c.category} href={`/courses/${c.slug}`} title={c.title} meta={next ? `Starts ${shortDate(next.start).split(", ")[1]}` : "Join waitlist"} figure={rupees(c.pricePaise)} action="View course" />;
}
