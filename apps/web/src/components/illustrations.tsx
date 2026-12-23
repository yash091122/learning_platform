/* Soft, playful SVG illustrations. Colors come from tokens via CSS vars. */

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

export function Trophy({ className }: IllProps) {
  return (
    <svg viewBox="0 0 220 260" className={className} aria-hidden>
      <defs>
        <linearGradient id="cup" x1="0" x2="1">
          <stop offset="0" stopColor="var(--color-butter)" />
          <stop offset="1" stopColor="var(--color-warning)" />
        </linearGradient>
        <linearGradient id="base" x1="0" x2="1">
          <stop offset="0" stopColor="var(--color-brand)" />
          <stop offset="1" stopColor="var(--color-brand-deep)" />
        </linearGradient>
      </defs>
      <g stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round">
        {/* handles */}
        <path d="M40 70c-30 0-34 50 6 62" fill="none" strokeWidth="10" stroke="var(--color-violet-deep)" />
        <path d="M180 70c30 0 34 50-6 62" fill="none" strokeWidth="10" stroke="var(--color-violet-deep)" />
        {/* cup */}
        <path d="M36 52h148c0 70-26 112-74 112S36 122 36 52z" fill="url(#cup)" />
        <ellipse cx="110" cy="52" rx="74" ry="20" fill="var(--color-blush)" />
        <ellipse cx="110" cy="56" rx="58" ry="12" fill="var(--color-violet)" opacity=".55" stroke="none" />
        {/* shine */}
        <path d="M58 80c4 30 16 52 32 64" fill="none" stroke="var(--color-app)" strokeWidth="7" strokeLinecap="round" opacity=".8" />
        {/* star */}
        <path
          d="M118 86l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z"
          fill="var(--color-blush)"
        />
        {/* stem + base */}
        <rect x="98" y="162" width="24" height="28" rx="8" fill="url(#base)" />
        <circle cx="110" cy="190" r="14" fill="var(--color-brand)" />
        <path d="M62 236c0-26 20-38 48-38s48 12 48 38z" fill="url(#base)" />
        <ellipse cx="110" cy="236" rx="48" ry="10" fill="var(--color-brand-deep)" />
      </g>
    </svg>
  );
}

export function GradCap({ className }: IllProps) {
  return (
    <svg viewBox="0 0 260 200" className={className} aria-hidden>
      <g stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round">
        <path d="M70 92v46c0 18 28 32 62 32s62-14 62-32V92" fill="var(--color-violet-deep)" />
        <path d="M70 138c0 18 28 32 62 32s62-14 62-32" fill="none" />
        <path d="M14 78 132 26l118 52-118 50z" fill="var(--color-violet)" />
        <path d="M44 74l88-38" stroke="var(--color-violet-soft)" strokeWidth="6" strokeLinecap="round" opacity=".8" />
        <path d="M132 78l70 22v54" fill="none" strokeWidth="4" stroke="var(--color-ink)" />
        <circle cx="202" cy="160" r="9" fill="var(--color-blush)" />
        <path d="M196 168l-6 22h24l-6-22z" fill="var(--color-butter)" />
        <ellipse cx="132" cy="78" rx="12" ry="6" fill="var(--color-ink)" />
      </g>
    </svg>
  );
}

export function Rocket({ className }: IllProps) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <g stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round">
        <path d="M70 150c-14 6-22 20-24 36 16-2 30-10 36-24z" fill="var(--color-brand)" />
        <path d="M60 128 40 126l24-34 26 4z" fill="var(--color-violet)" />
        <path d="M72 140l2 20 34-24-4-26z" fill="var(--color-violet)" />
        <path d="M70 136c20-60 60-104 112-118-14 52-58 92-118 112z" fill="var(--color-app)" />
        <circle cx="132" cy="70" r="16" fill="var(--color-sky)" />
        <path d="M162 22c6 4 12 10 16 16" stroke="var(--color-brand)" strokeWidth="8" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/* Decorative background: soft drifting aurora + fine grain, fixed behind content. */
export function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* aurora */}
      <span className="aurora-blob -left-[10vw] -top-[10vh] h-[55vmax] w-[55vmax] bg-brand/60" />
      <span className="aurora-blob right-[-15vw] top-[20vh] h-[45vmax] w-[45vmax] bg-violet/45" style={{ animationDelay: "-7s" }} />
      <span className="aurora-blob bottom-[-20vh] left-[20vw] h-[40vmax] w-[40vmax] bg-blush/40" style={{ animationDelay: "-14s" }} />
      <span className="grain" />
    </div>
  );
}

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
