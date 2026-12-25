// Everything the page says below the opening screen, in the order it is said. Change the words here.
import { HOME_FAQ } from '@/lib/catalog';
import { BRAND } from '@/lib/site';
import type { FlavourName } from '../jelly/flavours';
import { PARADE, type Role } from './roles';

const role = (word: string): Role => PARADE.find((r) => r.word === word)!;

export { BRAND };
export const SINCE = 2026;

/** One week of prep. The day goes on the wall behind him. */
export const DAY = [
  {
    hour: 'Mon', role: role('DSA'), ask: 'I still freeze on DP problems.',
    does: 'He teaches it live at 7:30 pm, one pattern at a time, then sets five problems that build on each other.',
    gets: 'a pattern you can spot, and the recording for later.',
  },
  {
    hour: 'Wed', role: role('Aptitude'), ask: 'My test score is stuck at 60%.',
    does: 'He finds the two sections eating your time and shows you the shortcut for each.',
    gets: 'a timed test on Thursday, and a score that moves.',
  },
  {
    hour: 'Fri', role: role('Interview'), ask: 'Can someone grill me before the real one?',
    does: 'He runs a full round the way interviewers do, then tells you honestly what worked.',
    gets: 'written feedback and three things to fix.',
  },
  {
    hour: 'Sun', role: role('Resume'), ask: 'Will my resume even get shortlisted?',
    does: 'He cuts the fluff, puts numbers on what you did, and keeps it to one page.',
    gets: 'a resume your tutor has signed off.',
  },
].map((d, i) => ({ ...d, stop: `day-${i + 1}` }));

/** The big job: who he splits into for it, and what each of them does. */
export const JOB = 'Get me placement-ready by March.', JOB_DONE = 'Done! You’re placement-ready.';
export const TEAM = [['DSA', 'teaches the patterns'], ['Aptitude', 'drills the tests'], ['Interview', 'runs the mocks'], ['Resume', 'fixes the resume']]
  .map(([word, doing], i) => ({ id: `t${i}`, doing, role: role(word) }));
export const STEPS = [
  ['Tell him the goal.', 'Your target and your timeline. Say it the way you would to a senior.'],
  ['He splits into a team.', 'A DSA tutor, an aptitude coach, a mock interviewer and a resume reviewer work on it at the same time.'],
  ['They melt back into one plan.', 'One timetable, one progress page, one place for doubts. Nothing to juggle.'],
];

/** How the platform behaves. */
export const VOWS = [
  ['Fixed days, fixed times.', 'Your batch meets on the same days each week, so prep fits around college.'],
  ['Miss one? It’s recorded.', 'Every class is up within a few hours, and you can ask doubts on it.'],
  ['Honest feedback.', 'Tutors who’ve done the hiring tell you what actually needs fixing.'],
  ['Not for you? Get a refund.', 'Within 7 days of your batch start, if you attended fewer than 3 classes.'],
];
/** What he asks you, and the two things you can say: the button, his answer, and the shape he takes with it. */
export const WISHES = [
  { ask: 'Your DSA class starts in 10 minutes. Join now?', yes: ['Join class', 'You’re in. Your tutor is live.', 'tick'], no: ['Not now', 'Okay. The recording will be up tonight.', 'clock'] },
  { ask: 'A mock interview slot opened on Thursday. Book it?', yes: ['Book it', 'Booked. I’ll remind you an hour before.', 'tick'], no: ['Later', 'Okay. I’ll hold it until tomorrow.', 'clock'] },
  { ask: 'Your final assignment is in. Claim your certificate?', yes: ['Claim it', 'Done. Anyone can verify it online.', 'tick'], no: ['Later', 'Okay. It will wait for you.', 'heart'] },
];

export const QUESTIONS = HOME_FAQ.map(({ q, a }) => [q, a] as const);

export interface Look { flavour: FlavourName; word: string; mold: string }
/** What he looks like further down the page. At the top he is whatever you want to crack. */
export const LOOKS: Record<string, Look> = {
  ...Object.fromEntries(DAY.map((d) => [d.stop, { flavour: d.role.flavour, word: d.hour, mold: d.role.mold }])),
  courses: { flavour: role('DSA').flavour, word: '', mold: role('DSA').mold },
  team: { flavour: 'ice', word: '', mold: 'ball' },
  boss: { flavour: 'grape', word: '', mold: 'ball' },
  questions: { flavour: 'orange', word: 'Hmm', mold: 'question' },
  get: { flavour: 'strawberry', word: BRAND, mold: 'ball' },
};
