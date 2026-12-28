// The words and the looks of the landing page. DAY is the page itself: a student at the top with the icons on their mind, all made
// of grains of ink. The others are the steps it is built up from; the pages that showed those are gone (see the git history).
// Sections read their words from here, not from their own files.
import { createContext, use } from 'react';
import { BRAND } from '@/lib/site';
import type { BackdropName } from '../jelly/backdrops';
import type { Grains } from '../jelly/flavours';
import { article, spoken, type Role } from './roles';
import { JOB_DONE, STEPS } from './story';

const FULL_DAY: Record<string, string> = { Mon: 'Monday', Wed: 'Wednesday', Fri: 'Friday', Sun: 'Sunday' };

const playful = {
  calm: false,
  fur: false,
  dots: false,
  /** Everything you can press is wobbly liquid glass. */
  glass: false,
  /** At the top there is a student, with what they want to crack on their mind. */
  face: false,
  /** What moves behind everything, see jelly/backdrops.ts. */
  backdrop: null as BackdropName | null,
  /** The student and the icons are made of grains: of light on a dark page, or of ink on a light one. */
  grains: null as Grains | null,
  heroSub: `${BRAND} turns into whatever your placement prep needs next. Live tutors who’ve done the hiring, on fixed days, in small batches.`,
  /** What one of PARADE is called on the wall and under its picture. */
  called: ((r) => r.word) as (r: Role) => string,
  whoTitle: 'One prep for every round.',
  who: (r: Role) => ({ before: `As ${article(spoken(r))} `, name: spoken(r), after: `, he ${r.does}` }),
  dayTitle: 'He changes with your week.',
  daySub: 'Say placements start in eight weeks. This is how one week of prep could go.',
  dayHead: ((r) => `He turns into ${article(spoken(r))} ${spoken(r)}.`) as (r: Role, day: string) => string,
  dayDoes: (does: string) => does,
  teamTitle: ['Too much for one?', 'He splits.'],
  steps: STEPS,
  jobDone: JOB_DONE,
  bossTitle: 'You stay in charge.',
  questionsTitle: 'Fair questions.',
};

export type Variant = typeof playful;

const PLAYFUL: Variant = playful;
const DOTS: Variant = { ...playful, dots: true, glass: true };
const called = (r: Role) => r.called ?? r.word;
/** There is a student on this page, so nobody else is called "he": it is Gradnex that does things. */
const FACE: Variant = {
  ...DOTS,
  face: true,
  heroSub: 'Whatever’s on your mind, there’s live prep for it. Tutors who’ve done the hiring, on fixed days, in small batches.',
  called,
  whoTitle: 'Everything you need to get placed.',
  who: (r) => ({ before: '', name: `${called(r)}:`, after: ` ${BRAND} ${r.does}` }),
  dayTitle: `${BRAND} fits your week.`,
  dayHead: (r, day) => `${r.word} on ${FULL_DAY[day] ?? day}`,
  dayDoes: (does) => does.replace(/^He /, `${BRAND} `),
  teamTitle: ['One goal.', 'A full team.'],
  steps: [
    [`Tell ${BRAND} the goal.`, 'Your target and your timeline. Say it the way you would to a senior.'],
    [`${BRAND} puts a team on it.`, 'A DSA tutor, an aptitude coach, a mock interviewer and a resume reviewer work on it at the same time.'],
    ['You get one plan.', 'One timetable, one progress page, one place for doubts. Nothing to juggle.'],
  ],
};
/** Everything is made of grains of ink on white, which turn red in the light. */
export const DAY: Variant = { ...FACE, backdrop: 'motes', grains: 'day' };

export const VariantContext = createContext<Variant>(PLAYFUL);
export const useVariant = () => use(VariantContext);
