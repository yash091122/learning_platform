// Where everybody belongs on the screen, worked out afresh for every frame.
import gsap from 'gsap';
import { CORE, inRow as besides, type Stage } from '../jelly/engine';
import { boxOf, find, spotOf } from '../lib/dom';
import { shelfId } from '../content/shelf';
import type { Reel } from './reel';

const glide = gsap.parseEase('sine.inOut'), clamp = gsap.utils.clamp;

/** Put everybody in place. Tells which stop he is nearest to, and how far the big job has got. */
export function place(stage: Stage, reel: Reel, face: boolean) {
  // Any element marked data-stop is a stop on his way down the page. He floats in the .spot inside it.
  const H = innerHeight, stops = [...document.querySelectorAll<HTMLElement>('[data-stop]')];
  // how far down the page we are, counted in stops: each begins as it comes up over the bottom edge, together with the heading above it
  const begins = (s: HTMLElement) => (s.previousElementSibling?.matches('.say') ? s.parentElement! : s).getBoundingClientRect().top;
  // he stays on his course card until it has left the screen, and only then goes on
  const at = stops.slice(1).reduce((sum, s, i) => sum + (stops[i].dataset.stop === 'courses' ? clamp(0, 1, (H * 0.45 - begins(s)) / (H * 0.4)) : clamp(0, 1, (H * 0.96 - begins(s)) / (H * 0.9))), 0);
  if (Math.abs(at - reel.stop) > 0.004) { stage.upward = at < reel.stop; reel.stop = at; }
  const mid = spotOf(find('.who .spot'))!, down = reel.brainy ? at >= 0.95 || mid.y < H * (reel.down ? 0.84 : 0.76) : at >= 0.5;
  const mind = face && !down ? reel.think(stage, boxOf(find('.bust'))!, clamp(0, 1, reel.brainy ? 1.2 - at * 2.4 : 1 - at * 3)) : null, inRow = mind ? reel.spot(mid, 0) : reel.follow(stage, mid);
  if (!mind) reel.leave();
  const spotAt = (s: HTMLElement) => (s.dataset.stop === 'who' ? inRow : mind && s === stops[0] ? mind : spotOf(s.querySelector('.spot')));
  const from = Math.min(Math.floor(at), stops.length - 2), k = reel.brainy && !from ? +down : glide(at - from), a = spotAt(stops[from]), b = spotAt(stops[from + 1]);
  if (a && b) stage.place(CORE, { born: a.born, brain: a.brain, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, wide: a.wide + (b.wide - a.wide) * k, push: (a.push ?? 0) * (1 - k) + (b.push ?? 0) * k, z: (a.z ?? 0) * (1 - k) + (b.z ?? 0) * k, rides: !k && stops[from].dataset.stop === 'courses' });
  // the icons let go of the student's thoughts and drop into the row, or rise back up to them
  if (reel.brainy && reel.down !== down) { if (reel.down !== null && reel.kept) stage.resettle([0, -1, 1, -2, 2].map(besides), down); reel.down = down; reel.moved = performance.now(); }
  document.querySelectorAll('.course .spot').forEach((c, i) => { if (i) stage.place(shelfId(i), { ...spotOf(c)!, rides: true }); });
  document.querySelectorAll<HTMLElement>('.team .mate').forEach((m, i) => { const s = spotOf(m); if (s) stage.place(`t${i}`, { ...s, z: 0.5 }); });

  const yard = boxOf(find('.hero .room'))!;
  stage.yard = at < 0.3 ? { left: 6, top: yard.y, right: innerWidth - 6, bottom: yard.y + yard.h } : { left: 0, top: 0, right: innerWidth, bottom: 9e3 };

  const team = boxOf(find('.team'))!, done = -team.y / Math.max(1, team.h - H);
  return { scene: stops[Math.round(at)].dataset.stop!, step: done < 0.24 ? 0 : done < 0.72 ? 1 : 2 };
}
