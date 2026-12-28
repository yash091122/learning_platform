/* Soft, playful SVG illustrations. Colors come from tokens via CSS vars. */

import { Art } from "./art";

type IllProps = { className?: string };

export function Sparkle({ className, delay = 0 }: IllProps & { delay?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        className="animate-twinkle"
        style={{ animationDelay: `${delay}ms` }}
        d="M12 1.5c.6 5.2 2.4 8.4 10.5 10.5-8.1 2.1-9.9 5.3-10.5 10.5C11.4 17.3 9.6 14.1 1.5 12 9.6 9.9 11.4 6.7 12 1.5z"
        fill="var(--color-butter)"
        stroke="var(--color-ink)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* Clean four-point glint (no outline) for use on coloured surfaces. */
export function Glint({ className, delay = 0, color = "var(--color-butter)" }: IllProps & { delay?: number; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        className="animate-twinkle"
        style={{ animationDelay: `${delay}ms` }}
        d="M12 0c.8 6.4 3.6 10.4 12 12-8.4 1.6-11.2 5.6-12 12-.8-6.4-3.6-10.4-12-12C8.4 10.4 11.2 6.4 12 0z"
        fill={color}
      />
    </svg>
  );
}

export function Star({ className, delay = 0 }: IllProps & { delay?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        className="animate-twinkle"
        style={{ animationDelay: `${delay}ms` }}
        d="M12 2.8l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.1l6.1-.7z"
        fill="var(--color-butter)"
        stroke="var(--color-ink)"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* The landing's drawings, under the names these pages know. `on="dark"` is for the charcoal cards. */
type DrawnProps = IllProps & { on?: "page" | "dark" };
export const Trophy = (p: DrawnProps) => <Art name="trophy" {...p} />;
export const GradCap = (p: DrawnProps) => <Art name="cap" {...p} />;
export const Rocket = (p: DrawnProps) => <Art name="rocket" {...p} />;

/* ───────── system screens (SH-01 to SH-04, SH-08) ───────── */

/* 404: a paper map with a dotted path that ends in a question mark */
export function LostMap({ className }: IllProps) {
  return (
    <svg viewBox="0 0 240 200" className={className} aria-hidden>
      <g stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round">
        <path d="M20 46 84 26l72 20 64-20v128l-64 20-72-20-64 20z" fill="var(--color-app)" />
        <path d="M84 26v128M156 46v128" fill="none" />
        <path d="M84 26l72 20v128l-72-20z" fill="var(--color-violet-soft)" />
        <path d="M44 132c18-6 22-30 44-34s32 22 54 12 20-40 40-44" fill="none" stroke="var(--color-brand-deep)" strokeWidth="4" strokeDasharray="2 9" strokeLinecap="round" />
        <circle cx="44" cy="132" r="9" fill="var(--color-mint)" />
        <path d="M168 34c0-12 22-12 22 0 0 8-11 9-11 18" fill="none" stroke="var(--color-ink)" strokeWidth="5" strokeLinecap="round" />
        <circle cx="179" cy="66" r="3.5" fill="var(--color-ink)" />
      </g>
    </svg>
  );
}

/* 500: a plug pulled out of its socket, with a little spark */
export function Unplugged({ className }: IllProps) {
  return (
    <svg viewBox="0 0 240 180" className={className} aria-hidden>
      <g stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M8 120c30 0 40-30 64-30" fill="none" strokeWidth="6" />
        <rect x="70" y="72" width="44" height="40" rx="12" fill="var(--color-brand)" />
        <path d="M114 82h16M114 102h16" strokeWidth="5" />
        <path d="M232 60c-30 0-40 30-64 30" fill="none" strokeWidth="6" />
        <rect x="150" y="68" width="40" height="44" rx="12" fill="var(--color-violet)" />
        <circle cx="160" cy="84" r="3" fill="var(--color-ink)" />
        <circle cx="160" cy="98" r="3" fill="var(--color-ink)" />
        <path d="M140 40l-6 14h10l-6 14" fill="none" stroke="var(--color-warning)" strokeWidth="4" />
        <path d="M120 132l-8 10M140 134v12M158 130l8 10" stroke="var(--color-danger)" strokeWidth="4" />
      </g>
    </svg>
  );
}

/* 403: a padlock on a soft shield */
export function Padlock({ className }: IllProps) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <g stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round">
        <path d="M100 14 170 40v54c0 44-30 76-70 92-40-16-70-48-70-92V40z" fill="var(--color-violet-soft)" />
        <path d="M70 92V74a30 30 0 0 1 60 0v18" fill="none" strokeWidth="10" stroke="var(--color-violet-deep)" />
        <rect x="56" y="90" width="88" height="66" rx="18" fill="var(--color-butter)" />
        <circle cx="100" cy="116" r="9" fill="var(--color-ink)" />
        <path d="M100 122v14" strokeWidth="6" strokeLinecap="round" />
        <path d="M68 104v30" stroke="var(--color-app)" strokeWidth="6" strokeLinecap="round" opacity=".8" />
      </g>
    </svg>
  );
}

/* Maintenance: a spanner crossed over a cog */
export function Toolkit({ className }: IllProps) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <g stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round">
        <g className="animate-spin-slow origin-center [transform-box:fill-box]">
          <path
            d="M100 36l10 2 4 14 12 5 12-8 14 14-8 12 5 12 14 4 2 10-2 10-14 4-5 12 8 12-14 14-12-8-12 5-4 14-10 2-10-2-4-14-12-5-12 8-14-14 8-12-5-12-14-4-2-10 2-10 14-4 5-12-8-12 14-14 12 8 12-5 4-14z"
            fill="var(--color-violet)"
          />
          <circle cx="100" cy="100" r="22" fill="var(--color-app)" />
        </g>
        <path d="M40 168 112 96a26 26 0 0 1 34-34l-16 16 4 14 14 4 16-16a26 26 0 0 1-34 34l-72 72a12 12 0 0 1-18-18z" fill="var(--color-brand)" />
      </g>
    </svg>
  );
}

/* Install prompt: a phone with the app tile on its home screen */
export function PhoneTile({ className }: IllProps) {
  return (
    <svg viewBox="0 0 120 160" className={className} aria-hidden>
      <g stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round">
        <rect x="22" y="6" width="76" height="148" rx="18" fill="var(--color-app)" />
        <rect x="46" y="14" width="28" height="6" rx="3" fill="var(--color-ink)" />
        <rect x="34" y="34" width="20" height="20" rx="6" fill="var(--color-sky)" />
        <rect x="66" y="34" width="20" height="20" rx="6" fill="var(--color-mint)" />
        <rect x="34" y="66" width="20" height="20" rx="6" fill="var(--color-blush)" />
        <rect x="62" y="62" width="28" height="28" rx="8" fill="var(--color-brand)" />
        <path d="M78 67l-8 11h7l-3 8 9-12h-7z" fill="var(--color-ink)" strokeWidth="1.5" />
      </g>
    </svg>
  );
}
