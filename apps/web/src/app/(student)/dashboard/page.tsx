import Link from "next/link";
import { CourseCard } from "@/components/course-card";
import { NextClassHero, StatTile } from "@/components/home-widgets";
import { EmptyState, ButtonLink } from "@/components/kit";
import { Reveal } from "@/components/motion";
import { WeeklyChart } from "@/components/progress-widgets";
import { SectionTitle } from "@/components/section-title";
import { Greeting } from "@/components/shell";
import {
  Announcements,
  ClassChangedNotice,
  CourseStrip,
  Leaderboard,
  TodoCard,
} from "@/components/student/home";
import { hoursByDay, lessonsByDay, ongoingCourses } from "@/lib/data";

export default function StudentHome() {
  return (
    <>
      <Greeting />
      <ClassChangedNotice />

      <div className="mt-6 grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <NextClassHero />
        </div>
        <Reveal
          immediate
          delay={0.9}
          className="grid grid-cols-2 gap-4 sm:gap-5 lg:col-span-4 lg:grid-cols-1"
        >
          <div data-reveal>
            <StatTile
              label="Classes"
              caption="Attended"
              value={78}
              unit="done"
              tone="brand"
              trend="12%"
              goal={100}
              chart="bars"
              series={lessonsByDay}
            />
          </div>
          <div data-reveal>
            <StatTile
              label="Hours"
              caption="Hours learned"
              value={43}
              unit="hrs"
              tone="violet"
              trend="5h"
              goal={50}
              chart="area"
              series={hoursByDay}
            />
          </div>
        </Reveal>
      </div>

      <section aria-labelledby="continue" className="mt-12">
        <div className="flex items-end justify-between">
          <SectionTitle id="continue">My courses</SectionTitle>
          <Link
            href="/dashboard/courses"
            className="rounded-pill px-3 py-2 text-sm font-bold text-brand-deep transition-colors hover:bg-brand-soft"
          >
            See all
          </Link>
        </div>
        {ongoingCourses.length ? (
          <CourseStrip>
            {ongoingCourses.slice(0, 3).map((c) => (
              <div key={c.id} className="w-[82%] shrink-0 snap-start sm:w-auto">
                <CourseCard course={c} />
              </div>
            ))}
          </CourseStrip>
        ) : (
          <div className="mt-4">
            <EmptyState
              title="No courses yet"
              body="Pick a batch that fits your week and your first live class shows up here."
              action={<ButtonLink href="/courses">Browse courses</ButtonLink>}
            />
          </div>
        )}
      </section>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <TodoCard />
        </div>
        <div className="lg:col-span-5">
          <Announcements />
        </div>
        <div className="lg:col-span-7">
          <WeeklyChart />
        </div>
        <div className="lg:col-span-5">
          <Leaderboard />
        </div>
      </div>
    </>
  );
}
