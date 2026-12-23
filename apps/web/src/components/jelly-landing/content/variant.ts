// The landing comes in four kinds: the playful original, a calmer one (/landing-new-2), one with the furry mascots
// (/landing-new-3), and one with him made of glowing particles (/landing-new-4). The last two have liquid glass buttons.
// Sections read their words from here, so the pages share one set of components.
import { createContext, use } from 'react';
import { BRAND } from '@/lib/site';
import { article, spoken, type Role } from './roles';
import { JOB_DONE, STEPS } from './story';

const FULL_DAY: Record<string, string> = { Mon: 'Monday', Wed: 'Wednesday', Fri: 'Friday', Sun: 'Sunday' };

const playful = {
  calm: false,
  fur: false,
  dots: false,
  /** Everything you can press is wobbly liquid glass. */
  glass: false,
  heroSub: `${BRAND} turns into whatever your placement prep needs next. Live tutors who’ve done the hiring, on fixed days, in small batches.`,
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

export const PLAYFUL: Variant = playful;
export const FURRY: Variant = { ...playful, fur: true, glass: true };
export const DOTS: Variant = { ...playful, dots: true, glass: true };
export const CALM: Variant = {
  calm: true,
  fur: false,
  dots: false,
  /** Everything you can press is wobbly liquid glass. */
  glass: false,
  heroSub: 'Live classes with tutors who’ve done the hiring. Fixed days, small batches and honest feedback.',
  who: (r) => ({ before: 'Your ', name: spoken(r), after: ` ${r.does}` }),
  dayTitle: 'A week of prep, planned for you.',
  daySub: 'Say placements start in eight weeks. One week could look like this.',
  dayHead: (r, day) => `${r.word} on ${FULL_DAY[day] ?? day}`,
  dayDoes: (does) => does.replace(/^He /, 'Your tutor '),
  teamTitle: ['One goal.', 'A full team.'],
  steps: [
    ['Tell us the goal.', 'Your target and your timeline, in your own words.'],
    ['A team works on it.', 'A DSA tutor, an aptitude coach, a mock interviewer and a resume reviewer, all at the same time.'],
    ['You follow one plan.', 'One timetable, one progress page, one place for doubts. Nothing to juggle.'],
  ],
  jobDone: 'Your plan is ready.',
  bossTitle: 'What you can count on.',
  questionsTitle: 'Common questions',
};

export const VariantContext = createContext<Variant>(PLAYFUL);
export const useVariant = () => use(VariantContext);
