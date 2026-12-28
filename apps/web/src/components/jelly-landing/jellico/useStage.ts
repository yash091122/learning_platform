// Puts him on the page: builds the stage on the canvas, plays the opening, and keeps telling him where he belongs.
import gsap from 'gsap';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Stage } from '../jelly/engine';
import { SHELF } from '../content/shelf';
import { asked, boxOf, find, spotOf, still } from '../lib/dom';
import { splash } from '../lib/splash';
import { intro } from './intro';
import { place } from './place';
import type { Reel } from './reel';
import { FLAVOURS, redWall, DEEP_WORD, GRAIN_LOOKS, WORD } from '../jelly/flavours';
import { font } from '../jelly/font';
import { useVariant } from '../content/variant';

/** How much longer a change takes on the page than in the opening. 1 is as fast as the opening, 2 is half as fast. */
const TEMPO = 1.3;
const PHOTO = '/hero/orbit/student.webp';

/** What can be done to him by hand. */
export interface Hands {
  tap(id: string): void;
  /** A piece was pulled off him. */
  pinch(id: string): void;
  /** A piece was dropped back on him. */
  returned(id: string): void;
}

export interface OnStage {
  stage: RefObject<Stage | null>;
  /** The opening is over: the page can arrive. */
  open: boolean;
  /** This browser cannot draw him. */
  broken: boolean;
  /** The stop he is at, and how far the big job has got. */
  scene: string; step: number;
  /** Goes up when the graphics card dropped everything and it all has to be shown again. */
  redrawn: number;
}

/** The windows in the course cards, as they lie on the screen just now. */
const windows = () => [...document.querySelectorAll<HTMLElement>('.course')].map((card, i) => ({ hue: SHELF[i].hue, box: boxOf(card)!, there: Number(card.style.opacity || 1), lit: card.matches(':hover, :focus-within') }));

export function useStage(canvas: RefObject<HTMLCanvasElement | null>, hands: RefObject<Hands | null>, reel: Reel): OnStage {
  const stage = useRef<Stage | null>(null);
  const [open, setOpen] = useState(false), [broken, setBroken] = useState(false), [redrawn, setRedrawn] = useState(0);
  const [scene, setScene] = useState('be'), [step, setStep] = useState(0);
  const { calm, fur, dots, face, backdrop, grains } = useVariant();

  useEffect(() => {
    reel.brainy = grains === 'day';
    let gone = false, placing = false, s: Stage | null = null, near = 'be', since = 0;
    const stop = new AbortController(), hurry = (e: KeyboardEvent) => { if (e.key === 'Escape') stop.abort(); };
    addEventListener('keydown', hurry); history.scrollRestoration = 'manual';

    const follow = () => {
      if (!placing || !s) return;
      const now = place(s, reel, face), t = performance.now(); setStep(now.step);
      // rushing past a stop on the way to another is not a visit
      if (now.scene !== near) { near = now.scene; since = t; } else if (t - since > 140) setScene(near);
    };

    void (async () => {
      await document.fonts.load(`${font.weight} 200px ${font.fat}`, 'Aa').catch(() => {});
      if (gone) return;
      const straight = calm || face || still() || !!asked(); // the calm page and the one with the student have no opening
      try {
        const made = await Stage.open(canvas.current!, {
          frame: follow,
          tap: (id) => hands.current?.tap(id), pinch: (id) => hands.current?.pinch(id), returned: (id) => hands.current?.returned(id),
          broken: (e) => { console.error(e); setBroken(true); stop.abort(); },
        }, fur ? 'fur' : dots ? 'dots' : 'jelly', face ? { src: PHOTO, paper: backdrop ? null : Number(new URLSearchParams(location.search).get('bg')), grains, word: grains ? GRAIN_LOOKS[grains].word : backdrop ? DEEP_WORD : WORD, where: () => (splash.on ? null : boxOf(find('.bust'))), // behind the loading screen he waits with coming together
           thoughts: () => reel.clouds, windows } : undefined);
        if (gone) return made.destroy();
        s = stage.current = made;
        if (straight) { placing = true; follow(); s.rest(); }
        else {
          scrollTo(0, 0);
          await intro(s, stop.signal, dots ? redWall() : FLAVOURS.strawberry); if (gone) return;
          // from the middle of the screen down to his place, while a drop of him flies up and becomes the navigation
          const was = s.core.size * s.core.part; placing = true; follow(); s.locked = false;
          if (stop.signal.aborted) s.rest();
          else {
            const spot = spotOf(find('.hero .spot'))!, nav = spotOf(find('.nav'))!;
            gsap.fromTo(s.core, { part: was / (spot.wide / 2 / s.unit) }, { part: 1, duration: 0.7, ease: 'back.out(1.6)', overwrite: 'auto' });
            s.land(); gsap.delayedCall(0.06, () => void s!.toss(nav.x, nav.y, 54, 0.42));
          }
        }
        const slowly = () => { if (s) s.tempo = TEMPO; };
        if (straight) slowly(); else gsap.delayedCall(1.5, slowly); // not before the page has arrived
      } catch (e) { console.error(e); setBroken(true); }
      if (splash.on) { const photo = new Image(); photo.src = PHOTO; await photo.decode().catch(() => {}); if (!gone) splash.ready(); await splash.gone; }
      if (!gone) setOpen(true);
    })();
    return () => { gone = true; stop.abort(); removeEventListener('keydown', hurry); s?.destroy(); stage.current = null; };
  }, [canvas, hands, reel, calm, fur, dots, face, backdrop, grains]);

  useEffect(() => {
    const again = () => setRedrawn((n) => n + 1);
    addEventListener('jellico:again', again);
    return () => removeEventListener('jellico:again', again);
  }, []);

  return { stage, open, broken, scene, step, redrawn };
}
