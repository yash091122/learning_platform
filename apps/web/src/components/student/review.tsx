"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, type MouseEvent } from "react";
import { useStored } from "@/lib/use-now";
import { StarIcon } from "../icons";
import { Button, Checkbox, Dialog, TextArea } from "../kit";
import { burstConfetti } from "../motion";

const LABELS = [
  "",
  "Not for me",
  "Could be better",
  "Good",
  "Really good",
  "Loved it",
];

/* SH-05: one review per course; stars, text, anonymous option, thanks */
export function useReviews() {
  return useStored<Record<string, number>>("reviews", {});
}

export function ReviewDialog({
  courseId,
  title,
  open,
  onClose,
}: {
  courseId: string;
  title: string;
  open: boolean;
  onClose: () => void;
}) {
  const [reviews, setReviews] = useReviews();
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState("");
  const [anon, setAnon] = useState(false);
  const [error, setError] = useState<string>();
  const done = reviews[courseId] !== undefined;

  const submit = (e: MouseEvent) => {
    if (!stars) return setError("Pick a star rating first");
    setReviews({ ...reviews, [courseId]: stars });
    burstConfetti(e.clientX, e.clientY, 30);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={done ? "Thanks for the review!" : `Rate ${title}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div
            key="thanks"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center"
          >
            <p className="text-5xl" aria-hidden>
              🎉
            </p>
            <p className="mt-3 text-muted">
              You gave it {reviews[courseId]} stars. Your tutor sees every
              review and it helps the next batch pick well.
            </p>
            <Button className="mt-5" onClick={onClose}>
              Done
            </Button>
          </motion.div>
        ) : (
          <motion.div key="form" exit={{ opacity: 0 }}>
            <div
              role="radiogroup"
              aria-label="Rating"
              className="flex justify-center gap-1"
              onMouseLeave={() => setHover(0)}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <motion.button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={stars === n}
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  onMouseEnter={() => setHover(n)}
                  onClick={() => {
                    setStars(n);
                    setError(undefined);
                  }}
                  whileHover={{ scale: 1.2, rotate: -8 }}
                  whileTap={{ scale: 0.85 }}
                  className={`grid h-12 w-12 place-items-center ${n <= (hover || stars) ? "text-butter" : "text-ink/15"}`}
                >
                  <StarIcon width={36} height={36} />
                </motion.button>
              ))}
            </div>
            <p className="mt-1 h-5 text-center text-sm font-bold text-muted">
              {LABELS[hover || stars]}
            </p>
            {error && (
              <p
                role="alert"
                className="text-center text-[13px] font-medium text-danger"
              >
                {error}
              </p>
            )}
            <TextArea
              label="What should others know?"
              rows={4}
              maxLength={600}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Pace, tutor, recordings, anything that helped"
              className="mt-4"
            />
            <div className="mt-4">
              <Checkbox
                checked={anon}
                onChange={setAnon}
                label="Post without my name"
              />
            </div>
            <Button className="mt-5 w-full" onClick={submit}>
              Submit review
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </Dialog>
  );
}

/* SH-05 trigger: ask once attendance passes 30% (and again on completion). "Later" hides it for this course. */
export const REVIEW_AT = 0.3;
export function ReviewPrompt({
  courseId,
  title,
  attended,
}: {
  courseId: string;
  title: string;
  attended: number;
}) {
  const [reviews, , ready] = useReviews();
  const [later, setLater, laterReady] = useStored<Record<string, boolean>>(
    "review-later",
    {},
  );
  const [open, setOpen] = useState(false);
  const show =
    ready &&
    laterReady &&
    attended >= REVIEW_AT &&
    reviews[courseId] === undefined &&
    !later[courseId];
  return (
    <>
      <AnimatePresence>
        {show && (
          <motion.aside
            aria-label="Rate this course"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center gap-3 rounded-[28px] border-[1.5px] border-violet-deep bg-violet-soft p-4 sm:p-5">
              <motion.span
                aria-hidden
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-butter text-ink"
                animate={{ rotate: [0, -12, 12, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 3 }}
              >
                <StarIcon width={22} height={22} />
              </motion.span>
              <p className="min-w-0 flex-1 basis-48">
                <b className="block">How is it going so far?</b>
                <span className="text-sm text-ink/70">
                  You have attended {Math.round(attended * 100)}% of classes. A
                  quick rating helps the next batch choose.
                </span>
              </p>
              <div className="flex gap-2">
                <Button variant="dark" onClick={() => setOpen(true)}>
                  Rate it
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setLater({ ...later, [courseId]: true })}
                >
                  Later
                </Button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
      <ReviewDialog
        courseId={courseId}
        title={title}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
