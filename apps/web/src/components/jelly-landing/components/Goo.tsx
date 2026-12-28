import { useEffect, useId, useRef } from 'react';
import { useVariant } from '../content/variant';
import { Liquid as LiquidButton } from '../../liquid-glass';
import { Skin } from '../lib/skin';

/** Only Chromium can bend what is behind an element; the others get frosted glass. */
const bends = typeof navigator !== 'undefined' && 'userAgentData' in navigator;

/** Put this first inside anything that is positioned, and it gets a skin of jelly. */
export function Goo({ dark = false, most, tinted = false }: { dark?: boolean; most?: number; tinted?: boolean }) {
  const { glass } = useVariant();
  const svg = useRef<SVGSVGElement>(null), id = useId();
  useEffect(() => { const s = new Skin(svg.current!, most); return () => s.destroy(); }, [most]);
  return (
    <>
    {glass && <span className={`pane${bends && !most ? ' liquid' : ''}${tinted ? ' tinted' : ''}`} aria-hidden="true" />}
    <svg ref={svg} className={dark && !glass ? 'goo dark' : 'goo'} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="s0" /><stop offset=".55" className="s1" /><stop offset="1" className="s2" /></linearGradient>
        <clipPath id={`${id}c`}><path className="edge" /></clipPath>
      </defs>
      <path className="edge flesh" fill={`url(#${id}g)`} />
      <g clipPath={`url(#${id}c)`}><path className="edge rim wide" /><path className="edge rim" /></g>
      <path className="glow" /><path className="glint" /><path className="glint" />
    </svg>
    </>
  );
}

/** For buttons that are plain on the jelly page and glass on the furry and particle ones. */
export function ButtonGlass({ tinted }: { tinted?: boolean }) {
  return useVariant().glass ? <><LiquidButton clear={!tinted} />{tinted && <i hidden className="red" />}</> : null;
}

/** What the glass does to the picture behind it. Once per page. */
export function Liquid() {
  return (
    <svg className="hidden" aria-hidden="true">
      <filter id="liquid" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".011 .017" numOctaves="2" seed="4" result="swell" />
        <feGaussianBlur in="swell" stdDeviation="3" result="smooth" />
        <feDisplacementMap in="SourceGraphic" in2="smooth" scale="70" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
