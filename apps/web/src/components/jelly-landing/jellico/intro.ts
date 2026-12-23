// The opening: a blank page, a drop of jelly, two eyes. He bursts into a ring of agents who circle him and pour back in.
// As the last one lands the colour floods out of him, and the page can arrive. Three seconds.
import gsap from 'gsap';
import { CORE, type Look, type Stage } from '../jelly/engine';
import type { Flavour } from '../jelly/flavours';
import { moldFor } from '../jelly/molds';
import { sound } from '../jelly/sound';
import { PARADE } from '../content/roles';

/** Each piece takes one job on the way out and another on the way round. */
const JOBS = [['DSA', 'Interview'], ['Aptitude', 'Resume'], ['Core CS', 'HR round'], ['System design', 'Tests'], ['Progress', 'Companies'], ['Doubts', 'Live class']];

/** Resolves once he is whole again and the page may arrive. `wall` is the colour that floods out of him. */
export async function intro(stage: Stage, stop: AbortSignal, wall: Flavour) {
  const core = stage.core, over = () => stop.aborted;
  const until = (what: Promise<void>) => Promise.race([what, new Promise<void>((done) => { if (stop.aborted) done(); stop.addEventListener('abort', () => done(), { once: true }); })]);
  const beat = (s: number) => new Promise<void>((done) => { if (stop.aborted) return done(); const t = gsap.delayedCall(s, done); stop.addEventListener('abort', () => { t.kill(); done(); }, { once: true }); });
  const looks = JOBS.map((pair, i) => pair.map((word): Look => { const r = PARADE.find((p) => p.word === word)!; return { id: `i${i}`, mold: moldFor(r.mold), flavour: r.flavour }; }) as [Look, Look]);
  void (async () => { for (const l of looks.flat()) { await stage.prepare(l.mold, l.flavour); await new Promise((on) => setTimeout(on)); } })(); // get the shapes ready while he grows

  // the middle of the screen is his for now
  const middle = () => { const u = stage.unit; stage.place(CORE, { x: innerWidth / 2, y: innerHeight / 2, wide: 2 * u * Math.min(0.95, (innerWidth / 2 / u) * 0.62) }); };
  middle();
  stage.locked = true; stage.blankPage();
  await until(stage.awake); await beat(0.06); if (over()) return;
  // a drop, and it grows
  sound.pop(1);
  gsap.to(core, { part: 1, duration: 0.8, ease: 'elastic.out(1,0.6)' });
  await beat(0.26); if (over()) return;
  gsap.to(core, { open: 1, duration: 0.18, ease: 'back.out(3)' });
  await beat(0.3); await until(stage.whole); if (over()) return;
  // he draws himself together, and bursts
  core.squash(3); gsap.to(core, { part: 0.84, duration: 0.13, ease: 'power2.in', overwrite: 'auto' });
  await beat(0.13); if (over()) return;
  await until(stage.whirl(looks));
  if (!over()) stage.theme(wall, '', () => null);
}
