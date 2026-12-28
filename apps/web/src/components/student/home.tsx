"use client";

/* S-01 Student home: the next live class, what is due soon, the courses. Everything else has its own page. */
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { ongoingCourses, student } from "@/lib/data";
import { assignments, at, cancelledNotice, getSession, JOIN_EARLY_MS, recordings, shortCourse, testState, tests, untilText } from "@/lib/student";
import { useNow } from "@/lib/use-now";
import { Heading, HomeHeader, HomeHero, QuietNote, RISE, stagger, StartsIn, to12, Todos } from "../home-kit";
import { Button, ButtonLink, EmptyState } from "../kit";
import { LiveBadge } from "../ui";
import { CoursePoster } from "./course-poster";
import { AppSearch, NotificationBell } from "./header-tools";

export function StudentHome() {
  return (
    <>
      <HomeHeader hello={`Hello, ${student.name}`}>
        <AppSearch />
        <NotificationBell />
      </HomeHeader>
      <QuietNote store="notice-moved">
        <b className="font-semibold">{cancelledNotice.title}</b> moved to <b className="font-semibold">{cancelledNotice.to}</b>
      </QuietNote>
      <NextClass />
      <div className="mt-8 space-y-14 lg:mt-4">
        <DueSoon />
        <MyCourses />
      </div>
    </>
  );
}

/* ───────── Next live class ───────── */
const START_IN_MS = 8 * 60 * 1000 + 42 * 1000; // mock: the class starts in about 9 minutes

function useCountdown() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const target = Date.now() + START_IN_MS;
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  return left;
}

function NextClass() {
  const next = getSession("c1")!;
  const [title, topic] = next.title.split(": ");
  const left = useCountdown() ?? START_IN_MS;
  const live = left === 0;
  return (
    <HomeHero
      eyebrow={live ? <LiveBadge /> : "Your next class"}
      title={title}
      word={live ? "Live" : to12(next.time)}
      art="cap"
      actions={
        <>
          {left <= JOIN_EARLY_MS ? (
            <ButtonLink href={`/dashboard/live/${next.id}`} size="lg" arrow className="min-w-44">
              Join class
            </ButtonLink>
          ) : (
            <Button size="lg" disabled className="min-w-44">
              Join class
            </Button>
          )}
          {live ? <p className="font-semibold">It has started</p> : <StartsIn ms={left} />}
        </>
      }
    >
      {topic && <span className="capitalize">{topic} </span>}with {next.tutor}
      <br />
      Today, {to12(next.time)} · {next.durationMin} min
    </HomeHero>
  );
}

const rank = (it: { urgent: boolean; open?: boolean }) => (it.urgent ? 2 : it.open ? 1 : 0);

/* ───────── Due soon: assignments, open tests, a recording to finish ───────── */
function DueSoon() {
  const now = useNow(60_000);
  const items = [
    ...assignments
      .filter((a) => a.status === "pending" || a.status === "late")
      .map((a) => {
        const ms = at(now, a.dueDay, a.dueTime) - now;
        const late = a.status === "late";
        return { href: `/dashboard/assignments/${a.id}`, art: "pencil", title: a.title, course: a.courseId, meta: late ? "Late, still accepted" : `Due ${untilText(ms)}`, urgent: late || ms < 24 * 3600e3 };
      }),
    ...tests.filter((t) => testState(t, now) === "live").map((t) => ({ href: `/dashboard/tests/${t.id}`, art: "clipboard", title: t.title, course: t.courseId, meta: `Open now, ${t.durationMin} min`, urgent: false, open: true })),
    ...recordings.filter((r) => r.watched > 0 && r.watched < 1).map((r) => ({ href: `/dashboard/recordings/${r.id}`, art: "cap", title: r.title, course: r.courseId, meta: `${Math.round(r.watched * 100)}% watched`, urgent: false })),
  ]
    .sort((a, b) => rank(b) - rank(a))
    .slice(0, 3);

  return (
    <section aria-labelledby="due">
      <Heading id="due" href="/dashboard/assignments">
        Due soon
      </Heading>
      {now ? (
        <Todos
          items={items.map((it) => ({
            ...it,
            meta: (
              <>
                {shortCourse(it.course)} · <span className={it.urgent ? "font-semibold text-danger" : ""}>{it.meta}</span>
              </>
            ),
          }))}
        />
      ) : (
        // the time decides what is due, so the list waits for it
        <div aria-hidden className="mt-2 h-72 md:mt-4 md:h-24" />
      )}
    </section>
  );
}

/* ───────── Courses: the landing's posters, each in its own colour ───────── */
function MyCourses() {
  return (
    <section aria-labelledby="mine">
      <Heading id="mine" href="/dashboard/courses">
        My courses
      </Heading>
      {ongoingCourses.length ? (
        <motion.ul variants={stagger()} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.15 }} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {ongoingCourses.slice(0, 4).map((c) => (
            <motion.li key={c.id} variants={RISE}>
              <CoursePoster course={c} />
            </motion.li>
          ))}
        </motion.ul>
      ) : (
        <div className="mt-4">
          <EmptyState title="No courses yet" body="Pick a batch that fits your week and your first live class shows up here." action={<ButtonLink href="/courses">Browse courses</ButtonLink>} />
        </div>
      )}
    </section>
  );
}
