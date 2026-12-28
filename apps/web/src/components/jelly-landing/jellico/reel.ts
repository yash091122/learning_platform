// The row of everybody he can be. He stands in the middle, with others to his left and right. It has no ends: it can be
// pushed along as far as you like, and it always comes to rest with somebody in the middle. Whoever that is, is him.
import gsap from 'gsap';
import { PARADE, type Role } from '../content/roles';
import { inRow, type Look, type Spot, type Stage } from '../jelly/engine';
import { moldFor } from '../jelly/molds';
import { still } from '../lib/dom';
import type { Thought } from '../jelly/thought';
import type { Box } from '../jelly/wall';

const COUNT = PARADE.length, { clamp, interpolate: mix, wrap } = gsap.utils;
const who = (i: number) => PARADE[wrap(0, COUNT, i)];
const look = (r: Role) => ({ mold: moldFor(r.mold), flavour: r.flavour });

/** Milliseconds somebody has to stay in the middle before the page turns to them. */
const SETTLE = 160;
/** The student has this many thoughts before and after the big one, and stays with each for so many seconds. */
const mind = () => (innerWidth < 700 ? 1 : 2), PACE = 2.8;
/** Seconds a thought takes out of his head, how long the next one waits, and how long they all wait for the head itself to be there. */
const BIRTH = 1.5, NEXT = 0.16, FIRST = 0.9;
/** Where thoughts come up: left or right of his head, how far out, and how far down. They lie in an arc on both sides, and one after the other they change sides. */
const PLACES: [side: number, out: number, down: number][] = [[1, 0.15, 0.17], [-1, 0.95, 0.46], [1, 0.2, 0.86], [-1, 0.15, 0.13], [1, 0.95, 0.5], [-1, 0.2, 0.85]];
const ease = gsap.parseEase('sine.inOut'), POP = gsap.parseEase('back.out(1.7)');

export class Reel {
  /** How far along the row we are, counted in people. A whole number has somebody right in the middle. */
  pos = 0;
  /** Pixels from one to the next. */
  step = 1;
  /** The buttons that carry their names, in the order of PARADE, and the box they lie in. */
  list: HTMLElement | null = null;
  /** Called when the page should turn to somebody new. */
  onTurn: (role: Role) => void = () => {};
  /** What each of them is called on this page. */
  called = (role: Role) => role.word;
  /** One thought follows the other by itself. */
  turning = false;
  /** The thoughts there are to draw, the buttons on them, and what he is just now. */
  clouds: Thought[] = []; thoughts: HTMLElement | null = null; word = '';

  /** Thoughts stream out of his head and back into it, instead of coming off the big one. */
  brainy = false;
  /** Then they are the same icons that stand in the row further down: whether they are out, whether they are down there, and since when. */
  kept = false; down: boolean | null = null; moved = 0;
  /** How far down the page we were, in stops, to tell which way it is scrolled. */
  stop = 0;
  /** How far each has come out of it, and whether the page has been elsewhere: then the big one is there already. */
  private born = new Map<number, number>(); private away = false;

  private sides = 2; private far = 0.78; private middle = 0; private told = 0; private since = 0;
  private was = 0; private then = 0; private laid = '';
  private held = 0; private grown = 0; private to = 0; private tween: gsap.core.Tween | null = null;

  /** Start with this one in the middle, before anybody has come out. */
  start(role: Role) { this.tween?.kill(); this.pos = this.was = this.to = this.middle = this.told = Math.max(PARADE.indexOf(role), 0); }

  /** Who should come out to stand beside him, nearest first. In the row a phone has room for one on either side. */
  others(thoughts = false): Look[] {
    this.sides = thoughts ? mind() : innerWidth < 700 ? 1 : 2;
    return [1, -1, 2, -2, 3, -3].filter((k) => Math.abs(k) <= this.sides).map((k) => ({ id: inRow(k), ...look(who(this.middle + k)) }));
  }

  // ------------------------------------------------------------ moving along

  /** On by so many. */
  go(by: number) { if (this.waiting) this.later += by; else this.glide(Math.round(this.to) + by, this.brainy && this.clouds.length ? 1.5 : 0.95, 'power2.inOut'); }
  /** The short way round to one of them. */
  goTo(i: number) { this.go(wrap(-COUNT / 2, COUNT / 2, i - Math.round(this.to) - this.later)); }
  /** While the others are on their way out or home nobody changes places, or they would lose count. What is asked meanwhile comes after. */
  hold() { if (!this.waiting) this.later = 0; this.waiting = true; if (this.pos !== this.middle) this.glide(this.middle, 0.3, 'power2.out'); }
  free(on: boolean) { const by = this.later; this.waiting = false; this.later = 0; if (on && by) this.go(by); }
  private waiting = false; private later = 0;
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

  /** Away from the student: nothing is on his mind. */
  leave() { this.clouds = []; this.born.clear(); this.away = true; }

  /** They are about to come out. Those on his mind, once the page has been elsewhere, come out of his head again. */
  arrive() { this.kept = this.brainy; if (this.away && !this.down) for (let k = -mind(); k <= mind(); k++) this.born.set(this.middle + k, k ? (-Math.abs(k) * NEXT) / BIRTH : 1); }
  /** This one in the middle from now on, and the others beside it to match. */
  dress(stage: Stage, role: Role) {
    this.start(role); this.born.clear(); this.away = true;
    for (let k = -this.sides; k <= this.sides; k++) if (k) { const l = look(who(this.middle + k)); void stage.become(inRow(k), l.mold, l.flavour); }
  }

  /** One frame further out of his head, for every thought from `first` on. */
  private bear(first: number, count: number, whole: boolean, dt: number) {
    const opening = !this.born.size;
    for (const i of this.born.keys()) if (i < first || i >= first + count) this.born.delete(i);
    for (let i = first; i < first + count; i++) {
      const had = this.born.get(i) ?? (opening && this.away ? 1 : opening ? -(FIRST + Math.abs(i - this.middle) * NEXT) / BIRTH : 0);
      this.born.set(i, still() ? +whole : whole ? Math.min(1, had + dt / BIRTH) : had);
    }
  }

  /**
   * The thoughts of whoever is in `box`. Every thought has a place of its own near his head and stays there: one at a time it
   * grows, and the oldest pops and makes room for a new one. `shown` is how much there is to see of them. Tells where the
   * big one is, who is him.
   */
  think(stage: Stage, box: Box, shown: number): Spot {
    const MIND = mind(), now = performance.now(), dt = Math.min(0.05, (now - this.then) / 1000), t = still() ? 0 : now / 1000, W = innerWidth, h = box.h, cx = W / 2;
    const whole = stage.helpers === 2 * MIND && stage.bodies.every((b) => !b.path);
    const idle = this.turning && (!this.brainy || shown > 0.9) && whole && !this.tween?.isActive() && stage.idleFor > 0.8 && !this.thoughts?.matches(':hover, :has(:focus-visible)');
    this.held = idle ? this.held + dt : 0; if (this.held > PACE) this.go(1);
    const stir = Math.min(1, Math.abs(this.clock()) * 0.6); this.pass(stage, MIND);
    this.grown = still() ? +whole : clamp(0, 1.4, this.grown + (whole ? dt * 1.5 : -dt * 4));

    if (this.brainy) this.bear(this.middle - MIND, 2 * MIND + 1, whole, dt);

    // on a wide screen they stay beside the big word (.face .hero .wall in fur.css), on others below it, clear of his face
    const wide = W >= 1000, beside = Math.min(360, W * 0.24), edge = cx - 14, first = this.middle - MIND;
    const big = Math.min(h * 0.26, W * 0.155, 60 + W * 0.045), small = Math.min(h * 0.145, W * 0.075);
    const all = Array.from({ length: 2 * MIND + 1 }, (_, n) => {
      const i = first + n, a = Math.abs(i - this.pos), [side, out, down] = PLACES[wrap(0, PLACES.length, i)], lit = ease(clamp(0, 1, 1 - a));
      const r = mix(small, big, lit) * clamp(0, 1, (MIND + 0.5 - a) * 2), near = wide ? beside + r * 1.15 + 24 * lit : edge - r;
      // out of his head, and back into it when its time is over or the page moves on
      const born = this.brainy ? clamp(0, 1, Math.min(this.born.get(i)!, (MIND + 0.5 - a) * 2)) : undefined;
      return { i, r, lit, born, full: this.brainy ? mix(small, big, lit) : r, x: cx + side * mix(near, Math.max(near, Math.min(edge, beside + 330) - r * 1.15), out), y: box.y + h * (wide ? down : 0.52 + down * 0.42) + Math.sin(t * 0.9 + i * 2.1) * 5 };
    });
    // they make room for each other, the small ones most, and stay on the screen
    for (let pass = 0; pass < 4; pass++) {
      for (const p of all) for (const q of all) if (q.i > p.i) {
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, over = (p.r + q.r) * 1.14 + 8 - d; if (over <= 0 || p.r < 1 || q.r < 1) continue;
        const k = p.r ** 2 / (p.r ** 2 + q.r ** 2); q.x += (dx / d) * over * k; q.y += (dy / d) * over * k; p.x -= (dx / d) * over * (1 - k); p.y -= (dy / d) * over * (1 - k);
      }
      for (const p of all) { p.x = clamp(p.r * 1.14 + 6, W - p.r * 1.14 - 6, p.x); p.y = clamp(box.y - 6 + p.r, box.y + h - p.r - 20, p.y); }
    }
    this.clouds = shown <= 0 ? [] : all.map(({ i, r, lit, x, y, born }) => {
      const hy = box.y + h * 0.24, far = Math.hypot(x - cx, y - hy) || 1, there = born !== undefined ? POP(clamp(0, 1, born * 2 - 0.9)) * shown : POP(clamp(0, 1, this.grown * 1.6 - Math.abs(i - this.middle) * 0.2)) * shown;
      return { x, y, r: r * there, lit, stir, seed: wrap(0, 7, i) * 1.9, head: [cx + ((x - cx) / far) * h * 0.34, hy + ((y - hy) / far) * h * 0.3] };
    });
    this.label(shown > 0.6); if (this.brainy && this.list && this.laid) { this.laid = ''; for (const li of this.list.children) (li as HTMLElement).style.visibility = 'hidden'; }
    const brain: [number, number] = [cx - h * 0.05, box.y + h * 0.2];
    const spot = (n: number): Spot => ({ x: all[n].x, y: all[n].y - all[n].r * 0.06, wide: all[n].full * 1.24, z: 0.3, born: all[n].born, brain });
    for (let k = -MIND; k <= MIND; k++) if (k) stage.place(inRow(k), spot(k + MIND));
    return spot(MIND);
  }

  /** Which of PARADE is the big one. */
  get front() { return wrap(0, COUNT, this.middle); }
  /** Keep the buttons on the thoughts. The big one is called what he is, also when somebody typed that. */
  private label(shown: boolean) {
    if (!this.thoughts) return;
    const box = this.thoughts.getBoundingClientRect(), by = new Map(this.clouds.map((c, n) => [wrap(0, COUNT, this.middle - mind() + n), c]));
    [...this.thoughts.children].forEach((li, i) => {
      const el = li as HTMLElement, c = by.get(i), there = shown && !!c && c.r > 12; el.style.visibility = there ? '' : 'hidden'; if (!there) return;
      const front = i === this.front, button = el.firstElementChild!, name = button.firstElementChild!, word = front && this.told === this.middle ? this.word : this.called(PARADE[i]);
      el.style.transform = `translate3d(${(c.x - box.left).toFixed(1)}px,${(c.y - box.top).toFixed(1)}px,0)`; el.style.setProperty('--wide', `${(2 * c.r).toFixed(1)}px`);
      if (name.textContent !== word) name.textContent = word;
      if (front) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current');
    });
  }

  /** How fast it is going, in people a second. */
  private clock() {
    const now = performance.now(), dt = (now - this.then) / 1000, speed = dt > 0 && dt < 0.12 ? (this.pos - this.was) / dt : 0;
    this.then = now; this.was = this.pos; return speed;
  }
  /** Half way from one to the next, the next one becomes him. */
  private pass(stage: Stage, sides: number) {
    while (!this.waiting && this.middle !== Math.round(this.pos)) {
      const way = this.pos > this.middle ? 1 : -1; this.middle += way; this.since = this.then;
      stage.shift(way, sides, look(who(this.middle + way * sides)));
    }
    if (this.middle !== this.told && this.then - this.since > SETTLE) { this.told = this.middle; this.onTurn(who(this.middle)); }
  }

  /** Put everybody in their place. `mid` is the place in the middle. */
  follow(stage: Stage, mid: Spot) {
    const speed = this.clock(); this.step = Math.min(mid.wide * 1.16, innerWidth * 0.5);
    this.far = clamp(0.5, 0.78, (innerWidth / 2 - 92) / this.step - 1); // the last ones stand closer where they would be cut off
    this.pass(stage, this.sides);
    for (let k = -this.sides; k <= this.sides; k++) if (k) stage.place(inRow(k), this.spot(mid, k, speed));
    this.lay(mid);
    return this.spot(mid, 0, speed);
  }

  /** Keep the names under them. */
  private lay(mid: Spot) {
    if (!this.list) return;
    const landed = this.brainy ? clamp(0, 1, (performance.now() - this.moved - 550) / 350) : 1;
    const box = this.list.getBoundingClientRect(), x = mid.x - box.left, y = mid.y - box.top, laid = [this.pos, x, y, mid.wide, this.sides, landed].map((v) => v.toFixed(2)).join();
    if (laid === this.laid) return; this.laid = laid;
    [...this.list.children].forEach((li, i) => {
      const s = (li as HTMLElement).style, d = wrap(-COUNT / 2, COUNT / 2, i - this.pos), a = Math.abs(d), there = a < this.sides + 0.42;
      s.visibility = there ? '' : 'hidden'; if (!there) return;
      const p = this.at({ x, y, wide: mid.wide }, d, 0), edge = Math.min(p.x + box.left, innerWidth - p.x - box.left);
      s.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`; s.setProperty('--wide', `${p.wide.toFixed(1)}px`); s.setProperty('--name', clamp(0, 1, Math.min((a - 0.4) * 2.5, (edge - 64) / 20) * landed).toFixed(2)); // no name is ever shown in part
    });
  }
}
