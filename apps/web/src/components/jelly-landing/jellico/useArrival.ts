// The page arrives around him, once the opening is over.
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { useLayoutEffect, type RefObject } from 'react';
import { asked, find, still } from '../lib/dom';
import { jelly } from '../lib/skin';
import { useVariant } from '../content/variant';

gsap.registerPlugin(useGSAP, SplitText);

export function useArrival(page: RefObject<HTMLElement | null>, open: boolean) {
  const { calm } = useVariant();
  useLayoutEffect(() => { if (!open) return; document.documentElement.classList.add('open'); asked()?.scrollIntoView(); }, [open]);

  useGSAP((_, safe) => {
    if (!open || still() || asked()) return;
    if (calm) { gsap.from('.hero h1, .hero .sub, .hero .press', { y: 16, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.08 }); return; }
    const { chars } = SplitText.create('.hero h1', { type: 'words,chars' }); gsap.set('.nav', { opacity: 0 });
    gsap.timeline()
      .from(chars, { yPercent: 130, scaleY: 0.2, opacity: 0, duration: 0.85, ease: 'elastic.out(1,0.65)', stagger: { each: 0.011, from: 'center' }, transformOrigin: '50% 100%' }, 0.2)
      .from('.hero .sub', { y: 26, opacity: 0, duration: 0.5, ease: 'power3.out' }, 0.46)
      // the drop lands and spreads out; for a moment it is still the colour he is
      .set('.nav', { opacity: 1 }, 0.42).from('.nav', { scaleX: 0.075, duration: 0.85, ease: 'elastic.out(1,0.62)' }, 0.42)
      .from('.nav', { scaleY: 0.72, duration: 0.7, ease: 'elastic.out(1.1,0.5)' }, 0.42)
      .from('.nav', { '--raw': 1, duration: 0.5, ease: 'power1.inOut' }, 0.42)
      .from('.nav > :not(.goo)', { opacity: 0, duration: 0.25 }, 0.64)
      .call(() => jelly.shake(find('.nav'), 160), [], 0.56)
      .from('.hero .ask', { y: 150, scaleX: 0.5, duration: 0.85, ease: 'elastic.out(1,0.7)' }, 0.44)
      .call(() => jelly.shake(find('.hero .ask'), 160), [], 0.66)
      .from('.hero .hint, .hero .knobs, .hero .credit', { opacity: 0, duration: 0.4 }, 0.95);
    // letters squash when you run over them
    const squash = safe!((e: Event) => {
      const c = e.currentTarget as Element;
      gsap.timeline().to(c, { scaleY: 0.66, scaleX: 1.2, duration: 0.09, transformOrigin: '50% 100%', overwrite: true }).to(c, { scaleY: 1, scaleX: 1, duration: 1, ease: 'elastic.out(1.1,0.4)' });
    });
    chars.forEach((c) => c.addEventListener('pointerenter', squash));
    return () => chars.forEach((c) => c.removeEventListener('pointerenter', squash));
  }, { dependencies: [open], scope: page });
}
