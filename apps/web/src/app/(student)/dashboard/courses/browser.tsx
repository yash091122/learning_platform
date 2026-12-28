"use client";

/* My courses: the title, which ones, and their posters. Search (the header's) finds everything else. */
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { StarIcon } from "@/components/icons";
import { Button, ButtonLink, EmptyState } from "@/components/kit";
import { CoursePoster } from "@/components/student/course-poster";
import { AppSearch } from "@/components/student/header-tools";
import { PageTitle, PillTabs } from "@/components/student/kit";
import { ReviewDialog, useReviews } from "@/components/student/review";
import { courses, type Course } from "@/lib/data";

const TABS = ["Ongoing", "Upcoming", "Completed"] as const;
type Tab = (typeof TABS)[number];
const inTab = (tab: Tab) => courses.filter((c) => c.status === tab.toLowerCase());
const COUNTS = { Ongoing: inTab("Ongoing").length, Upcoming: inTab("Upcoming").length, Completed: inTab("Completed").length };
const EMPTY: Record<Tab, string> = {
  Ongoing: "Courses with live classes running right now show here.",
  Upcoming: "Batches you have paid for that have not started yet show here.",
  Completed: "Finished courses show here, with your certificate and a chance to rate them.",
};

export function CoursesBrowser() {
  const [tab, setTab] = useState<Tab>("Ongoing");
  const [rating, setRating] = useState<Course | null>(null);
  const list = inTab(tab);

  return (
    <>
      <PageTitle text="My courses">
        <AppSearch />
      </PageTitle>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 150, damping: 20, delay: 0.25 }}>
        <PillTabs tabs={TABS} value={tab} onChange={setTab} label="Course status" counts={COUNTS} className="mt-5 lg:mt-7" />
      </motion.div>

      {list.length ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:mt-8 lg:gap-5 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {list.map((c, i) => (
              <motion.li
                key={c.id}
                id={c.id}
                initial={{ opacity: 0, y: 64, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 150, damping: 20, delay: 0.1 + i * 0.08 } }}
                exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
                className="flex scroll-mt-6 flex-col gap-3"
              >
                <div className="flex-1">
                  <CoursePoster course={c} detail />
                </div>
                {c.status === "completed" && (
                  // read again once the dialog, which saves it, has closed
                  <RateButton key={rating ? "open" : "closed"} id={c.id} onClick={() => setRating(c)} />
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <div className="mt-6">
          <EmptyState title={`Nothing ${tab.toLowerCase()} yet`} body={EMPTY[tab]} action={<ButtonLink href="/courses">Browse courses</ButtonLink>} />
        </div>
      )}
      {rating && <ReviewDialog courseId={rating.id} title={rating.title} open onClose={() => setRating(null)} />}
    </>
  );
}

function RateButton({ id, onClick }: { id: string; onClick: () => void }) {
  const [reviews] = useReviews();
  return (
    <Button variant="ghost" className="w-full" onClick={onClick}>
      <StarIcon width={18} height={18} className="text-warning" />
      {reviews[id] ? `You rated it ${reviews[id]}/5` : "Rate this course"}
    </Button>
  );
}
