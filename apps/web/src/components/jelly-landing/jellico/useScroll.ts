// The page drags him, and the navigation, along a little.
import gsap from 'gsap';
import { useEffect, type RefObject } from 'react';
import type { Stage } from '../jelly/engine';
import { still } from '../lib/dom';
import { jelly } from '../lib/skin';
import { smoothWheel } from '../lib/wheel';

export function useScroll(stage: RefObject<Stage | null>, open: boolean) {
  useEffect(() => {
    if (!open) return;
    const calm = still(), off = calm ? () => {} : smoothWheel(); let y = scrollY;
    const moved = () => {
      const d = gsap.utils.clamp(-120, 120, scrollY - y); y = scrollY;
      if (!calm) jelly.sag(-d * 0.75);
      stage.current?.drag(calm ? 0 : d * 0.0026);
    };
    addEventListener('scroll', moved, { passive: true });
    return () => { off(); removeEventListener('scroll', moved); };
  }, [stage, open]);
}
