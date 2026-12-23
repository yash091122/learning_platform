// Shapes and words take a moment to make. They are made ahead, one at a time, while nothing else is going on.
import { useEffect, type RefObject } from 'react';
import { PARADE } from '../content/roles';
import { LOOKS, WISHES } from '../content/story';
import type { Stage } from '../jelly/engine';
import { moldFor } from '../jelly/molds';

const quiet = () => new Promise<void>((done) => setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(() => done(), { timeout: 900 }) : done()), 120));

export function useReady(stage: RefObject<Stage | null>, open: boolean) {
  useEffect(() => {
    if (!open) return;
    let gone = false;
    void (async () => {
      await stage.current?.whole;
      for (const { mold, flavour, word } of [...PARADE, ...Object.values(LOOKS), ...WISHES.flatMap((w) => [w.yes[2], w.no[2]]).map((mold) => ({ mold, flavour: LOOKS.boss.flavour, word: '' }))]) {
        await quiet(); if (gone) return;
        await stage.current?.prepare(moldFor(mold), flavour);
        if (word) { await quiet(); if (gone) return; stage.current?.ready(word); }
      }
    })();
    return () => { gone = true; };
  }, [stage, open]);
}
