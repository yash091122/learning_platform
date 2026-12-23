// The row of everybody he can be. He stands in the middle, with others to his left and right. It has no ends: it can be
// pushed along as far as you like, and it always comes to rest with somebody in the middle. Whoever that is, is him.
import gsap from 'gsap';
import { PARADE, type Role } from '../content/roles';
import { inRow, type Look, type Spot, type Stage } from '../jelly/engine';
import { moldFor } from '../jelly/molds';
import { still } from '../lib/dom';

const COUNT = PARADE.length, { clamp, interpolate: mix, wrap } = gsap.utils;
const who = (i: number) => PARADE[wrap(0, COUNT, i)];
const look = (r: Role) => ({ mold: moldFor(r.mold), flavour: r.flavour });

/** Milliseconds somebody has to stay in the middle before the page turns to them. */
const SETTLE = 160;

export class Reel {
  /** How far along the row we are, counted in people. A whole number has somebody right in the middle. */
  pos = 0;
  /** Pixels from one to the next. */
  step = 1;
  /** The buttons that carry their names, in the order of PARADE, and the box they lie in. */
  list: HTMLElement | null = null;
  /** Called when the page should turn to somebody new. */
  onTurn: (role: Role) => void = () => {};

  private sides = 2; private far = 0.78; private middle = 0; private told = 0; private since = 0;
  private was = 0; private then = 0; private laid = '';
  private to = 0; private tween: gsap.core.Tween | null = null;

  /** Start with this one in the middle, before anybody has come out. */
  start(role: Role) { this.tween?.kill(); this.pos = this.was = this.to = this.middle = this.told = Math.max(PARADE.indexOf(role), 0); }

  /** Who should come out to stand beside him, nearest first. A phone has room for one on either side. */
  others(): Look[] {
    this.sides = innerWidth < 700 ? 1 : 2;
    return [1, -1, 2, -2].filter((k) => Math.abs(k) <= this.sides).map((k) => ({ id: inRow(k), ...look(who(this.middle + k)) }));
  }

  // ------------------------------------------------------------ moving along

  /** On by so many. */
  go(by: number) { this.glide(Math.round(this.to) + by, 0.95, 'power2.inOut'); }
  /** The short way round to one of them. */
  goTo(i: number) { this.go(wrap(-COUNT / 2, COUNT / 2, i - Math.round(this.to))); }
  /** Held by a hand: exactly there. */
  push(pos: number) { this.tween?.kill(); this.pos = this.to = pos; }
  /** Let go at some speed, having started from `from`. A flick goes on to the next one, a hard one a few further. */
  release(from: number, speed = 0) {
    const moved = this.pos - from; let by = Math.round(moved + clamp(-2.5, 2.5, speed * 0.16)); if (!by && Math.abs(moved) > 0.12) by = Math.sign(moved);
    const way = from + by - this.pos, pace = speed * Math.sign(way);
    this.glide(from + by, pace > 1 ? clamp(0.6, 1.3, (4 * Math.abs(way)) / pace) : 0.9, 'power3.out');
  }
  /** Come to rest with whoever is nearest. */
  rest() { if (this.pos % 1) this.glide(Math.round(this.pos), 0.4, 'power2.out'); }
  private glide(to: number, duration: number, ease: string) {
    this.to = to; this.tween?.kill();
    if (still()) this.pos = to; else this.tween = gsap.to(this, { pos: to, duration, ease });
  }

  // ------------------------------------------------------------ every frame

  /** Where the one `k` places to the right of him stands. They get smaller on the way out, and are gone before they have to change ends. */
  spot(mid: Spot, k: number, speed = 0): Spot { return this.at(mid, this.middle + k - this.pos, speed); }
  private at(mid: Spot, d: number, speed: number): Spot {
    const a = Math.abs(d), end = this.sides + 0.5, size = a <= 1 ? mix(1, 0.56, a) : this.sides === 1 ? mix(0.56, 0, (a - 1) * 2) : a <= 2 ? mix(0.56, 0.36, a - 1) : mix(0.36, 0, (a - 2) * 2);
    const out = a <= 1 ? a : 1 + (a - 1) * this.far;
    return { x: mid.x + Math.sign(d) * out * this.step, y: mid.y + mid.wide * 0.1 * Math.min(a, 1), wide: mid.wide * (a < end ? size : 0), push: -speed * this.step * (a <= 1 ? 1 : this.far) };
  }

  /** Put everybody in their place. `mid` is the place in the middle. */
  follow(stage: Stage, mid: Spot) {
    const now = performance.now(), dt = (now - this.then) / 1000, speed = dt > 0 && dt < 0.12 ? (this.pos - this.was) / dt : 0;
    this.then = now; this.was = this.pos; this.step = Math.min(mid.wide * 1.16, innerWidth * 0.5);
    this.far = clamp(0.5, 0.78, (innerWidth / 2 - 92) / this.step - 1); // the last ones stand closer where they would be cut off
    // half way from one to the next, the next one becomes him
    while (this.middle !== Math.round(this.pos)) {
      const way = this.pos > this.middle ? 1 : -1; this.middle += way; this.since = now;
      stage.shift(way, this.sides, look(who(this.middle + way * this.sides)));
    }
    for (let k = -this.sides; k <= this.sides; k++) if (k) stage.place(inRow(k), this.spot(mid, k, speed));
    if (this.middle !== this.told && now - this.since > SETTLE) { this.told = this.middle; this.onTurn(who(this.middle)); }
    this.lay(mid);
    return this.spot(mid, 0, speed);
  }

  /** Keep the names under them. */
  private lay(mid: Spot) {
    if (!this.list) return;
    const box = this.list.getBoundingClientRect(), x = mid.x - box.left, y = mid.y - box.top, laid = [this.pos, x, y, mid.wide, this.sides].map((v) => v.toFixed(2)).join();
    if (laid === this.laid) return; this.laid = laid;
    [...this.list.children].forEach((li, i) => {
      const s = (li as HTMLElement).style, d = wrap(-COUNT / 2, COUNT / 2, i - this.pos), a = Math.abs(d), there = a < this.sides + 0.42;
      s.visibility = there ? '' : 'hidden'; if (!there) return;
      const p = this.at({ x, y, wide: mid.wide }, d, 0), edge = Math.min(p.x + box.left, innerWidth - p.x - box.left);
      s.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`; s.setProperty('--wide', `${p.wide.toFixed(1)}px`); s.setProperty('--name', clamp(0, 1, Math.min((a - 0.4) * 2.5, (edge - 64) / 20)).toFixed(2)); // no name is ever shown in part
    });
  }
}
