// The colour of everything. The stage paints the wall behind him; the page takes its own colours from the same flavour.
import { useEffect, type RefObject } from 'react';
import { BRAND, type Look } from '../content/story';
import { CORE, type Stage } from '../jelly/engine';
import { faceWall, FLAVOURS, nightWall, redWall } from '../jelly/flavours';
import { moldFor } from '../jelly/molds';
import { useVariant } from '../content/variant';
import { boxOf, find } from '../lib/dom';

/** `wall` is the stop whose wall the big word is printed on. */
export function useTheme(stage: RefObject<Stage | null>, open: boolean, { flavour, word, mold }: Look, wall: string, redrawn: number) {
  const { dots, face, grains } = useVariant();
  useEffect(() => {
    if (!open) return;
    const red = dots && !face && word === BRAND, c = grains === 'night' ? nightWall() : face ? faceWall() : red ? redWall() : FLAVOURS[flavour];
    stage.current?.theme(c, word, () => boxOf(find(`[data-stop="${wall}"] .wall`)));
    const root = document.documentElement.style; document.documentElement.classList.toggle('red', red);
    for (const k of ['milk', 'ink', 'jelly', 'word'] as const) root.setProperty(`--${k}`, c[k]);
    find('meta[name=theme-color]')?.setAttribute('content', c.milk);
  }, [stage, open, flavour, word, wall, redrawn, dots, face, grains]);

  // said again at every stop: leaving half way through a change, somebody else may have taken his place
  useEffect(() => { if (open) void stage.current?.become(CORE, moldFor(mold), flavour); }, [stage, open, mold, flavour, wall]);
}
