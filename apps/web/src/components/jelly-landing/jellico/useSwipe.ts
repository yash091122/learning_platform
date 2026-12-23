// Pushing the row along: with a finger, with a mouse, or with two fingers on a touchpad.
import { useEffect, type RefObject } from 'react';
import type { Reel } from './reel';

export function useSwipe(row: RefObject<HTMLElement | null>, reel: Reel, used: () => void) {
  useEffect(() => {
    const el = row.current!, off = new AbortController(), on = { signal: off.signal };
    let hand: { id: number; x: number; from: number; pos: number; moving: boolean } | null = null, trail: { t: number; x: number }[] = [], swiped = -1e3;

    el.addEventListener('pointerdown', (e) => { if (e.button === 0) { hand = { id: e.pointerId, x: e.clientX, from: 0, pos: 0, moving: false }; trail = []; } }, on);
    el.addEventListener('pointermove', (e) => {
      if (hand?.id !== e.pointerId) return;
      if (!hand.moving) {
        if (Math.abs(e.clientX - hand.x) < 7) return;
        hand = { ...hand, x: e.clientX, from: Math.round(reel.pos), pos: reel.pos, moving: true };
        el.setPointerCapture(e.pointerId); el.classList.add('held'); used();
      }
      trail.push({ t: e.timeStamp, x: e.clientX }); while (e.timeStamp - trail[0].t > 90) trail.shift();
      reel.push(hand.pos - (e.clientX - hand.x) / reel.step);
    }, on);
    const up = (e: PointerEvent) => {
      if (hand?.id !== e.pointerId) return;
      const { moving, from } = hand, a = trail[0], b = trail.at(-1); hand = null; el.classList.remove('held');
      if (!moving) return;
      swiped = e.timeStamp;
      reel.release(from, a && b && b.t - a.t > 12 && e.timeStamp - b.t < 60 ? (a.x - b.x) / reel.step / ((b.t - a.t) / 1000) : 0);
    };
    el.addEventListener('pointerup', up, on); el.addEventListener('pointercancel', up, on);
    // the click at the end of a swipe is not a click
    el.addEventListener('click', (e) => { if (e.timeStamp - swiped < 80) { e.preventDefault(); e.stopPropagation(); } }, { ...on, capture: true });

    let pause = 0, from = 0;
    el.addEventListener('wheel', (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // that one is for the page
      e.preventDefault(); used();
      if (pause) clearTimeout(pause); else from = Math.round(reel.pos);
      reel.push(reel.pos + (e.deltaX * (e.deltaMode === 1 ? 34 : 1)) / reel.step);
      pause = window.setTimeout(() => { pause = 0; reel.release(from); }, 120);
    }, { ...on, passive: false });

    return () => { off.abort(); clearTimeout(pause); };
  }, [row, reel, used]);
}
