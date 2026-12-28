// The courses on show on /landing-new-5: the first of each kind that still has seats, and the icon that goes with it.
import { activeCourses, type Category } from '@/lib/catalog';
import { HUES } from '@/lib/course-hue';
import { CORE } from '../jelly/engine';
import { PARADE } from './roles';

const KINDS: [Category, string][] = [['DSA', 'DSA'], ['Aptitude', 'Aptitude'], ['Core CS', 'Core CS'], ['System Design', 'System design'], ['HR & Behavioral', 'HR round'], ['Resume', 'Resume']];

export const SHELF = KINDS.flatMap(([category, word]) => {
  const role = PARADE.find((r) => r.word === word)!;
  for (const course of activeCourses) { const batch = course.batches.find((b) => b.seatsLeft > 0); if (course.category === category && batch) return [{ course, batch, role, hue: HUES[category] }]; }
  return [];
});
/** Where the batches for one of PARADE are: its own kind of course, or all of them when there is no such kind. */
const MORE: [Category, string][] = [['Company-specific', 'Interview'], ['Company-specific', 'Companies'], ['HR & Behavioral', 'GD']];
export function batchesFor(word: string) {
  const kind = [...KINDS, ...MORE].find(([, w]) => w === word)?.[0];
  return kind ? `/courses?category=${encodeURIComponent(kind)}` : '/courses';
}
/** Who lies in which case. He takes the first himself. */
export const shelfId = (i: number) => (i ? `c${i}` : CORE);
