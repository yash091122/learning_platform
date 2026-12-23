// The colour of everything. The stage paints the wall behind him; the page takes its own colours from the same flavour.
import { useEffect, type RefObject } from 'react';
import { BRAND, type Look } from '../content/story';
import { CORE, type Stage } from '../jelly/engine';
import { FLAVOURS, redWall } from '../jelly/flavours';
import { moldFor } from '../jelly/molds';
import { useVariant } from '../content/variant';
import { boxOf, find } from '../lib/dom';

/** Him, small, for the browser tab: in whatever colour he is now. */
const badge = (c: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M33 4c17-1 27 11 27 28 0 18-11 28-28 28C14 60 4 49 4 32 4 15 16 5 33 4z" fill="${c}"/><path d="M15 19c4-6 10-8 17-8" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".85"/><ellipse cx="23" cy="32" rx="5" ry="7"/><ellipse cx="42" cy="32" rx="5" ry="7"/><circle cx="21.6" cy="29" r="2" fill="#fff"/><circle cx="40.6" cy="29" r="2" fill="#fff"/></svg>`)}`;

/** `wall` is the stop whose wall the big word is printed on. */
export function useTheme(stage: RefObject<Stage | null>, open: boolean, { flavour, word, mold }: Look, wall: string, redrawn: number) {
  const { fur, dots } = useVariant();
  useEffect(() => {
    if (!open) return;
    const red = dots && word === BRAND, c = red ? redWall() : FLAVOURS[flavour];
    stage.current?.theme(c, word, () => boxOf(find(`[data-stop="${wall}"] .wall`)));
    const root = document.documentElement.style; document.documentElement.classList.toggle('red', red);
    for (const k of ['milk', 'ink', 'jelly', 'word'] as const) root.setProperty(`--${k}`, c[k]);
    find('meta[name=theme-color]')?.setAttribute('content', c.milk); if (!fur && !dots) find('link[rel=icon]')?.setAttribute('href', badge(c.jelly));
  }, [stage, open, flavour, word, wall, redrawn, fur, dots]);

  useEffect(() => { if (open) void stage.current?.become(CORE, moldFor(mold), flavour); }, [stage, open, mold, flavour]);
}
