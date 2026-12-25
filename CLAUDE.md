# Project brief: Placement Course Platform (Gradnex)

## Role
Senior full-stack engineer and product designer. Production-quality, fully responsive web app. Minimal, readable, typed code. Prefer simple solutions. Do not add features that were not asked for.

## Product
Students buy placement-prep courses and attend live classes taught by tutors on fixed weekly days and times. Roles: Student, Tutor, Admin. Core: course catalog, batches with weekly schedule, payments, own live classroom (no Zoom), recordings, materials, assignments, quizzes, progress, certificates, notifications, AI doubt solver, dashboards, admin panel.
Product name: Gradnex (in code: `BRAND` in `apps/web/src/lib/site.ts`).

## Tech stack (fixed)
- Frontend: Next.js (App Router) + TypeScript + Tailwind CSS (v4: tokens live in `apps/web/src/app/globals.css` under `@theme`)
- Backend: Node.js 22 + TypeScript, NestJS. No Django.
- DB: PostgreSQL + Prisma. Cache/queues: Redis + BullMQ. Realtime: Socket.IO
- Live video: Cloudflare Stream Live behind a VideoProvider interface (LiveKit later for small sessions). No Zoom/Meet.
- Payments: Razorpay (verified, idempotent webhooks). Email: Resend. WhatsApp: provider adapter (Interakt / Meta Cloud API)
- Files: Cloudflare R2 (pre-signed). Replays: Bunny Stream. AI: Claude API, server-side only, per-user limits
- Validation: Zod. Tests: Vitest/Jest + Playwright. Lint: ESLint + Prettier
- Monorepo: apps/web, apps/api, packages/ui, packages/types

## Design system (soft and playful)
Rounded bento cards, warm peach and periwinkle, dark charcoal for contrast, big friendly numbers.
- Colors: brand #FFA36C / soft #FFE9D9 / deep #C2622B; violet #8E92E8 / soft #E9EAFD / deep #5C60C4; mint #7DDBB5, butter #FFD96B, blush #FFB3C7, sky #8FD3FF; ink #2B2D33, muted #6F7482 (darkened from #8A8F9C for WCAG AA), app #FFF8F2, line #F1E3D6; success #4CC38A, warning #FFB84D, danger #F2645C, live #FF5C5C
- Radius: card 32px, pill 999px. Shadow soft: 0 8px 24px rgba(43,45,51,0.08). Font: Plus Jakarta Sans
- Cards: 28-36px radius, tinted fill, 1.5px border in the deep shade of the same color
- Buttons/chips: pill, 48px high, peach primary with charcoal text
- Featured/live cards: charcoal with a white circular arrow button
- Nav: floating dark pill bottom bar on mobile/tablet (active tab = black circle), left sidebar on desktop (≥1024)
- Big bold stats, small muted labels, rounded icons, soft 3D-style illustrations, stars motif
- Backdrop: linear-gradient(180deg, #FFE7CC, #FFF8F2)
- No raw hex in components. Use tokens (or `var(--color-*)` inside SVG).

## Responsive rules
- Mobile first (360px). No horizontal scroll from 320px. Breakpoints: <640 mobile, 640-1024 tablet, >1024 desktop. Max content width 1200px
- Mobile: single column, bottom nav, sticky primary CTA, full-width cards, 44px min tap targets
- Tablet: 2-col grids. Desktop: sidebar, 2-3 col grids, tables for tutor/admin
- Tables → stacked cards on mobile; modals → bottom sheets on mobile
- Fluid type (clamp), next/image, lazy loading, aspect-ratio. Safe areas + prefers-reduced-motion
- Test at 360, 390, 768, 1024, 1440

## Clean UX rules
1. One primary action per screen (peach button)
2. Max 5 main nav items, clear labels
3. Every page: loading (skeleton), empty (friendly text + action), error (message + retry), success
4. Forms: inline validation, helpful messages, autofocus, correct input types, never clear data on error
5. Checkout: batch → coupon → pay. Show total with GST breakup
6. Student home: next live class with countdown and big Join first
7. Spacing scale 4, 8, 12, 16, 24, 32; consistent cards and icons
8. Plain, friendly, short copy
9. WCAG AA, visible focus rings, labels, alt text, keyboard nav
10. LCP < 2.5s on 4G, code-split heavy pages, no layout shift
11. Confirm destructive actions; offer undo where possible
12. Never trust the client for price, role or access

## Live classroom
- Join activates 10 min before start; only enrolled+paid students and the assigned tutor
- Short-lived signed playback token per user after enrollment + time-window check
- Tutor: Go Live from browser (camera, mic, screen) or OBS; moderate chat; Start/End class
- Students: watch only (v1), raise hand, chat, Q&A queue, auto-resume on weak networks
- Recording automatic in Stream; job copies to Bunny/R2 and attaches to session
- Attendance: 30s heartbeat while playing; present at 60% of class time
- Layout: tutor video large; chat/participants side panel on desktop, bottom sheet on mobile
- Red LIVE badge with pulsing dot on dashboards while live

## Data and API rules
- /api/v1, JSON, UTC timestamps, money in paise, UUID ids
- Response { data, meta }; errors { error: { code, message, details } }
- Role-based access on every endpoint; tutors only touch their own courses/batches
- Razorpay: server creates order, verifies signature, webhook is source of truth, idempotent, one payment = one enrollment
- Atomic seat updates; 10-minute seat hold at checkout
- Rate-limit auth, OTP, AI and payment routes. Secrets in env only; validate env at startup

## Working rules
- Plan first, then code. One feature at a time
- Tests for payments, enrollment, scheduling, permissions
- Small commits. Run lint, type-check and tests before saying done
- Short functions; no over-engineering or duplication
- If unclear, ask one short question
- Do not add a dependency without saying why

## Definition of done (per page)
Responsive at 360/768/1440; all four states; keyboard accessible; no console errors; matches tokens; no horizontal scroll; Lighthouse perf + a11y > 90.

## Current state
- `apps/web`: Next.js 16 + Tailwind v4, all screens on mock data (no API yet).
  - `(landing)` group: `/` is the jelly landing (`components/jelly-landing/`, a port of Jellico by Aryan Rana, used with the owner's permission; keep the footer credit). WebGL jelly engine in `jelly/*`, React glue in `jellico/*`, sections in `sections/*`, placement copy in `content/roles.ts` + `content/story.ts`, assets in `public/jelly`. Client-only (`client.tsx`, `ssr: false`); CSS in `jelly.css` is scoped under `.jl` / `html.jl-on` (class removed on unmount). No PublicShell on `/` (only `MaintenanceGate`). React Compiler lint rules are off for that folder only. The older landing (`components/site/landing.tsx`, orbit hero, journey) is kept but no longer used on `/`.
  - `(public)` group, `PublicShell` in `components/site/shell.tsx` (header + search, footer, WhatsApp, cookie banner): `/courses`, `/courses/[slug]` (+ batch picker), `/tutors`, `/tutors/[slug]`, `/teach`, `/teach/thanks`, `/about`, `/contact`, `/help`, `/demo`, `/blog`, `/blog/[slug]`, `/terms`, `/privacy`, `/refund-policy`, `/verify`, `/verify/[certId]`. Catalog data: `src/lib/catalog.ts`; site constants: `src/lib/site.ts`. Landing "How it works" is the pinned horizontal journey (`components/site/journey.tsx`): one continuous panorama of 5 wide 3D scenes (`public/journey/scene-N.webp`, AI-generated in Figma, floor colour-matched to `--color-app` so they blend edge to edge) with a claymorphism path along the bottom (pressed groove, striped peach clay fill revealed by a GSAP-scrubbed clip-path, springy clay button per stage) and animated SVG cards on top (desktop only); stacked and centre-cropped on phones. Its keyframes (`.j-*`) live at the end of `globals.css`. Rename image files when replacing them (Next caches optimised images by URL). Landing hero stage is the orbit scene (`components/site/orbit-hero.tsx`, styles `.orbit-*` in `globals.css`): rows 150-981 of a 1440-wide design, scaled by CSS to the page width and pulled up under the CTAs (full layout from 1024px; tablets/phones see the centre 760px without side cards). A real student photo (`public/hero/orbit/student.webp`, plus ring tiles and avatar photos there, taken from the 21st.dev orbit-cards-hero component) inside a tilted 3D ring of curved cards spun by rAF (paused off-screen, still for reduced motion), floating cards, connector lines, badge and corner notes, with mouse + scroll parallax via `useSceneMotion`/`ParallaxItem` (`scene-motion.tsx`). The old crowd (`hero-crowd.tsx`) is no longer used. Character renders (`public/hero/*-v2.webp`) keep their original eyes; `components/site/gaze.tsx` makes the eyes follow the cursor with a small WebGL warp around each iris (eye centres/radii in natural pixels; desktop fine pointer only, off for reduced motion). Never paint over the eyes in the renders.
  - `(auth)` group, `AuthShell` in `components/auth/shell.tsx`: `/signup`, `/login`, `/verify-otp`, `/verify-email`, `/forgot-password`, `/reset-password`, `/onboarding`. Session-expired modal (`components/auth/session-expired.tsx`) lives in the student shell; opens on the `auth:expired` window event or `?session=expired`.
  - `(checkout)` group, `CheckoutShell` in `components/checkout/shared.tsx`: `/checkout/[batchId]` (C-01: offers, payer, terms, 10-min seat hold, sticky summary), `/checkout/status` (C-02, polls 3s, 'Still checking' after 60s), `/checkout/success` (C-03, countdown, .ics, invoice, WhatsApp group), `/checkout/failed` (C-04). Mock order/hold/GST logic: `src/lib/checkout.ts` (orders in localStorage; prices GST-inclusive 18%). Test gateway sheet `components/checkout/gateway.tsx`: any UPI pays, `fail@upi` or card `4000 0000 0000 0002` declines, `slow@upi` stays pending. Coupons `PLACED10`, `FIRST500`. Full batches: b4, b13.
  - `(student)` group (Part D, S-01 to S-24): student app under `/dashboard/*` (the guide's `/app/*`). Routes: home, `courses` + `courses/[id]` (workspace tabs; `?state=revoked`), `schedule` (week/month), `live/[sessionId]` (classroom; `?state=waiting|live|ended|denied`, `?net=weak`), `recordings` + `[id]` (player), `materials`, `assignments` + `[id]`, `tests` + `[id]` + `[id]/result`, `progress`, `doubts` (AI + tutor), `interview`, `resume`, `certificates`, `payments` (refund sheet), `notifications`, `settings`, `support`, `refer`, `profile` (hub for pages outside the 5 mobile tabs). Mock data `src/lib/data.ts` (courses) + `src/lib/student.ts` (sessions, recordings, assignments, tests, certificates, payments, notifications, tickets, referral); student state kept in localStorage via `useStored` (`src/lib/use-now.ts`). Screens in `components/student/*`. Demo password for settings/delete is the login password.
  - `(tutor)` group (Part E, T-01 to T-15): `AppShell role="tutor"` under `/tutor/*`. Routes: home (Today), `courses` + `courses/[id]/edit` (`?preview=1`), `batches` + `new` + `[id]` + `[id]/students`, `sessions/[id]` (Go live setup), `live/[sessionId]` (control room; `?net=drop`), `assignments` + `[id]` (grading; `?new={batchId}`), `tests` + `new` (`?batch=`) + `[id]` (results), `doubts`, `earnings`, `settings`, `menu` (mobile hub). Pending tutors land on `/tutor/pending` (in the `(auth)` group, no app menu). Mock data `src/lib/tutor.ts` (signed-in tutor `ME` = Neha Kapoor); screens in `components/tutor/*`; local edits kept in localStorage (`tutor-*` keys).
  - `(admin)` group (Part F, AD-01 to AD-21): `AppShell role="admin"` under `/admin/*` (noindex). Routes: home (dashboard), `live`, `analytics`, `users` + `[id]`, `tutor-applications` (`?id=`), `tutors`, `team`, `courses` + `[id]/review`, `batches`, `reviews`, `payments` (`?status=`, `?q=`), `refunds`, `coupons`, `payouts`, `content`, `broadcasts`, `support`, `settings`, `audit`, `menu` (mobile hub). Mock data `src/lib/admin.ts`; screens in `components/admin/*` (shared bits in `admin/kit.tsx`, charts in `admin/charts.tsx`). Staff roles owner / manager / support via `ROLE_PERMS`; nav and pages are gated by `Guard` (UI only, the API must enforce). Signed-in staff email in localStorage `admin-staff`; audit log `admin-audit`; row edits `admin-*` keys. Sensitive actions ask for the login password and write an audit entry.
  - Shared and system screens (Part G, SH-01 to SH-08) in `components/system.tsx`: 404 (`app/not-found.tsx`, search goes to `/courses?q=`), error screen with an error code and Try again (every group's `error.tsx` + `app/global-error.tsx`), 403 `AccessDenied` (AppShell shows it when the signed-in role does not match the area; mock session in localStorage `session`, set on email login, cleared on opening `/login`), maintenance (`/maintenance`, plus `MaintenanceGate` in the public, checkout, student and tutor shells while admin Settings > Maintenance is on; admin, auth and `/live/` pages stay open). Share sheet `components/share.tsx` (course, blog, certificate, referral). Review form `components/student/review.tsx` (`ReviewPrompt` from 30% attendance; also on completed courses and certificates). Uploader `components/student/uploader.tsx`. Install prompt `components/install-prompt.tsx` (student shell, phones/tablets, from the 3rd visit, "Not now" snoozes 14 days) with `app/manifest.ts` and `public/icon-*.png`. Platform messages catalog `src/lib/messages.ts`, edited in admin Settings > Templates. Status page URL `STATUS_URL` in `lib/site.ts`.
  - Mock auth (`src/lib/mock-auth.ts`, replaced by the API): login `student@demo.in` / `Demo@1234` (tutor: `tutor@demo.in`, pending tutor: `pending@demo.in`, admin owner: `admin@demo.in`, admin support: `support@demo.in`, same password), OTP `123456`, duplicate email `taken@example.com`, coupon `PLACED10`, demo tokens `?token=demo|expired|used`. Batch picker sends to `/login?next=/checkout/{batchId}`.
  - Forms: Zod schemas in `src/lib/validation.ts` (to be shared with the API). Shared form/UI kit: `components/kit.tsx` (Button, Field, PasswordField, Dialog/bottom sheet, Accordion, toasts, etc.).
  - Fonts: Plus Jakarta Sans + Caveat (`font-hand`) for handwritten notes.
  - Icons: `components/icons.tsx`, built from the SVG set in `public/icons` (currentColor). Avatars: `public/avatars/*.webp` (compressed from `public/avatar` SVGs); pick with `BOY(n)` / `GIRL(n)` from `lib/avatars.ts` so faces match names.
- Logo: `BrandMark` in `components/icons.tsx` (path and downloadable-document version in `lib/site.ts`, colour `--color-logo`). Tab and app icons: `app/favicon.ico`, `app/apple-icon.png`, `public/icon-*.png`.
- Shared components currently live in `apps/web/src/components`; move to `packages/ui` in the shared-UI phase.
- Animation stack: Tailwind CSS v4 + Framer Motion (`motion` package, import from `motion/react`) + GSAP (`gsap`, `@gsap/react`; ScrollTrigger, SplitText, DrawSVG — all free).
  - Framer Motion: springs, hover/tap, shared-layout indicators (`layoutId`), AnimatePresence lists, pointer parallax, magnetic buttons, digit flips. Configured via `<MotionConfig reducedMotion="user">` in `components/providers.tsx`.
  - GSAP: intro timelines, SplitText headlines, scroll reveals, counters, line drawing, scroll parallax, confetti. Use `useAnim()` from `lib/gsap.ts` (scoped, auto-cleanup, respects reduced motion). Elements with `data-anim` start hidden in CSS until GSAP shows them.
  - Primitives: `components/motion.tsx` (AnimatedTitle, Reveal, Counter, DrawLine, ScrollFloat, burstConfetti, Magnetic, ParallaxStage/Layer, RollingDigits, useHideOnScroll).
  - No 3D tilt or cursor glow (removed by request).
- Note: dynamic pages must not await `params`/`searchParams` at the top: pass the promise to a `*Body` child inside `<Suspense fallback={<Loading />}>` (the group's `loading.tsx`), or Next 16 reports "URL data outside of Suspense" on navigation.
- Note: Next 16 has `cacheComponents` on — read `Date.now()`/`new Date()` only on the client (effects or useSyncExternalStore).
