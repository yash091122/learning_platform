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

## Design system (calm neutrals with pastel red, liquid glass)
60-30-10, so nobody tires of looking at it: about 60% warm off-white, 30% soft greys, sand and charcoal, and red (at most 10%) only for the logo, main buttons, the chosen menu item, live, progress and drawings. Never a red page background or a large red card.
Every page shares the homepage's look: glossy wobbly glass, ink-and-red 2D drawings. True red hue only: not orange, pink or dusty rose. Soft on the eyes, never gritty or cluttered.
- Colors (token names are kept from the first design, so most are neutrals now): brand #F54B4B / soft #F6EEEC / deep #B82A2E, press #D43A3A (small red things with white text); violet #F2B8B5 / soft #F6F3F1 / deep #57393C; mint #CFEEDE (success tint), butter #F3EBE8, blush #EEDED9, sky #F3F1EF; ink #211A1B, muted #665C5B, app #FAF8F6, line #E9E2DF; success #1F7A4F, warning #F2A33C, danger #C81E1E, live #E0282B
- Fonts (`lib/fonts.ts`): JetBrains Mono for h1-h3 (`--font-head`, tight tracking), Fredoka for everything else, 700 at most
- `app/glass.css` (unlayered, so it beats utilities) restyles the repeated classes: `rounded-card border-white` = white glass, `rounded-card bg-ink` = charcoal featured card with white text (tokens change inside it, and its ink buttons turn red), large `bg-brand`/`bg-violet` = warm sand card with ink text
- Buttons: `components/liquid-glass` (GlassButton's glass from liquidglass.onemorethink.dev, MIT; every file but `index.tsx` is copied verbatim, never edit those). `<Liquid />` as first child of any pill button or link; `clear` for white ones, else it is painted in the button's own solid background. `Button`/`ButtonLink` in `kit.tsx` already have it. Not for tabs and filter chips. Needs a solid background colour (no gradient) and no `whileTap`/`overflow-hidden`
- `components/glass-nav.tsx`: `<GlassNav>` = the kit's GlassTabBar (press or drag the lens) going to pages; used by the app's bottom bar and the public header (desktop). 2 to 5 sections only. Its labels lie on top of the lens, and `LensFill` gives the lens one plain colour (else the bar's end shows inside it as a second glass). `Toggle` in `ui.tsx` = the kit's glass Switch. Both need `@ui-sdk/core` + `@ui-sdk/react` (pinned beta). `dark:` only follows a `.dark` class (`globals.css`), as the site is light
- `components/glass.tsx`: `<Glass>` as first child of a positioned `.wob` element = the white card: GlassCard's frosted glass (same kit, MIT) cut to a wobbling edge (`tone="liquid"` is the lighter CSS glass of the nav). Lists and anything that scrolls or clips go in their own box inside the `.wob`. `[--rim:var(--color-ink)]` on the card colours its edge (selected, error). Not for long text (legal pages) or popovers; `JellyTouch` squashes anything round that is pressed; `Backdrop` = faint drifting dust and glow; `MeshBackdrop` = the signed-in app's (student, tutor, admin) warm off-white gradient with a breath of red in one corner (`.mesh` in `glass.css`)
- `components/home-kit.tsx`: what the student, tutor and admin homes are built from (HomeHeader, QuietNote, HomeHero with its big word and drawing, Todos, Columns): open under hairlines, no cards
- `components/course-card.tsx`: `CourseCard` = the one course card, everywhere: tall; a poster-like cover (gradient, sun, arrows, grid, two white bubbles whose words are in `lib/course-covers.ts`, a cartoon student and a floating 3D object: `public/courses/{slug}-student.webp`, `-object.webp`; never a real face), then a frosted glass panel over its foot with the title, the date, the price (or % done) on the right and a white button that turns red on hover; 4 in a row from 1280 that turns red on hover. `CourseTile` (`site/course-tile.tsx`) gives it a catalog course, `CoursePoster` (`student/course-poster.tsx`) the student's own (`cover` = the catalog slug whose pictures it uses). `/courses` (`site/catalog.tsx`): search, one row of topic pills, the cards; other filters in a sheet, all kept in the URL
- Tutors use the same card: `PosterCard` + `PosterFoot` (`course-card.tsx`), as `TutorPoster` (`site/tutors.tsx`), with `public/tutors/{slug}.webp` (cut from their avatar, flat at the bottom; a new tutor needs one). `/tutors/[slug]` lies in a `<Stage>` of the tutor's first subject; `.frost` = its frosted boxes
- `/teach` uses the course page's shape too (`StageRed` with `who` = a tutor's picture, form in `.frost`); `/teach/thanks` shows its three steps as `PosterCard`s. `/help` is the course page's stage whole: topics are its steps, questions its rows
- `Poster` in `student/course-poster.tsx` makes the tests list, with `artOf(course)` as its drawing
- `components/student/rows.tsx`: `Row` (open line under a hairline that fills with the course colour: big time or marks, title, drawing) and `CourseDot`, for assignments and the schedule. `PageTitle` in `student/kit.tsx` = the large title of a list page. An assignment, a test before it starts and its result open with `HomeHero` (time left, marks or minutes as the big word)
- `components/student/doubt-ai/`: the one black page (asked for): `.night*` in `glass.css`, lit red from below. `agent.ts` + `shader.ts` + `bust.ts` = WebGL figure of grains on springs (`place`, `spell` a sentence, `gather` into the figure, `setState` for the 12 states); `flights.ts` carries answer words out of it, `mound.ts` is the voice animation, `dictation.ts` the browser's speech to text, `index.tsx` the GSAP timelines. From the Particle Agent and Glyph Mound components; canned answers in `answers.ts` until the API
- `components/art.tsx`: `<Art name>` = the landing's drawings (`on="dark"` on charcoal cards). `cap` is a live-class monitor, `trophy` an offer letter
- Course colours: each category has its own pastel in `lib/course-hue.ts` (`HUES`, `hueVars` → `--hue-*`; hex values live only there): the landing's course cards (WebGL fill in `jelly/window.ts`), `CourseTile`, and the course pages (`<Stage category>` in `components/stage.tsx`, which also points the brand tokens at the course's colour). Buttons and drawings stay red on all of them, and so does the rest of the site
- Radius: card 32px, pill 999px. Buttons/chips: pill, 48px high. Primary = red glass with white text, dark = ink, light = clear glass
- Nav: floating glass bar at the top (public), GlassTabBar at the bottom on mobile/tablet, wobbly glass sidebar on desktop (≥1024): a slim rail of 5 icons for every role (`Rail` in `shell.tsx`; the face at its foot opens the hub with every other page: `/dashboard/profile`, `/tutor/menu`, `/admin/menu`)
- No raw hex in components. Use tokens (or `var(--color-*)` inside SVG).

## Responsive rules
- Mobile first (360px). No horizontal scroll from 320px. Breakpoints: <640 mobile, 640-1024 tablet, >1024 desktop. Max content width 1200px
- Mobile: single column, bottom nav, sticky primary CTA, full-width cards, 44px min tap targets
- Tablet: 2-col grids. Desktop: sidebar, 2-3 col grids, tables for tutor/admin
- Tables → stacked cards on mobile; modals → bottom sheets on mobile
- Fluid type (clamp), next/image, lazy loading, aspect-ratio. Safe areas + prefers-reduced-motion
- Test at 360, 390, 768, 1024, 1440

## Clean UX rules
1. One primary action per screen (red button)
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
  - `(landing)` group: `/` is `DayLanding`, the only landing page: the light landing with the student, icons that stream out of his head and drop or rise with the scrolling, and the G loading screen (`components/Splash.tsx`). The earlier variants (`/landing-new*`) were removed; comments that still name them say where a look came from. It is built on the jelly landing (`components/jelly-landing/`, a port of Jellico by Aryan Rana, used with the owner's permission; keep the footer credit). WebGL jelly engine in `jelly/*`, React glue in `jellico/*`, sections in `sections/*`, placement copy in `content/roles.ts` + `content/story.ts`, assets in `public/jelly`. Client-only (`client.tsx`, `ssr: false`); CSS in `jelly.css` is scoped under `.jl` / `html.jl-on` (class removed on unmount). No PublicShell on `/` (only `MaintenanceGate`). React Compiler lint rules are off for that folder only. The older landing (`components/site/landing.tsx`, orbit hero, journey) is kept but no longer used on `/`.
  - `(public)` group, `PublicShell` in `components/site/shell.tsx` (header + search, footer, WhatsApp, cookie banner): `/courses`, `/courses/[slug]` (an open, full-width stage, no card, in `components/site/course-detail.tsx`: morphing shape in the look of the course card's cover (`StageRed cover={catalog slug}`: its gradient, sun, grid, student and 3D object) with the title, frosted glass rows, icon steps that swap the rows on the right via `?tab=`, floating price dock; shared pieces in `components/stage.tsx`, `.stage-*` in `glass.css`; + batch picker), `/tutors`, `/tutors/[slug]`, `/teach`, `/teach/thanks`, `/about`, `/contact`, `/help`, `/demo`, `/blog`, `/blog/[slug]`, `/terms`, `/privacy`, `/refund-policy`, `/verify`, `/verify/[certId]`. Catalog data: `src/lib/catalog.ts`; site constants: `src/lib/site.ts`. Landing "How it works" is the pinned horizontal journey (`components/site/journey.tsx`): one continuous panorama of 5 wide 3D scenes (`public/journey/scene-N.webp`, AI-generated in Figma, floor colour-matched to `--color-app` so they blend edge to edge) with a claymorphism path along the bottom (pressed groove, striped peach clay fill revealed by a GSAP-scrubbed clip-path, springy clay button per stage) and animated SVG cards on top (desktop only); stacked and centre-cropped on phones. Its keyframes (`.j-*`) live at the end of `globals.css`. Rename image files when replacing them (Next caches optimised images by URL). Landing hero stage is the orbit scene (`components/site/orbit-hero.tsx`, styles `.orbit-*` in `globals.css`): rows 150-981 of a 1440-wide design, scaled by CSS to the page width and pulled up under the CTAs (full layout from 1024px; tablets/phones see the centre 760px without side cards). A real student photo (`public/hero/orbit/student.webp`, plus ring tiles and avatar photos there, taken from the 21st.dev orbit-cards-hero component) inside a tilted 3D ring of curved cards spun by rAF (paused off-screen, still for reduced motion), floating cards, connector lines, badge and corner notes, with mouse + scroll parallax via `useSceneMotion`/`ParallaxItem` (`scene-motion.tsx`). The old crowd (`hero-crowd.tsx`) is no longer used. Character renders (`public/hero/*-v2.webp`) keep their original eyes; `components/site/gaze.tsx` makes the eyes follow the cursor with a small WebGL warp around each iris (eye centres/radii in natural pixels; desktop fine pointer only, off for reduced motion). Never paint over the eyes in the renders.
  - `(auth)` group, `AuthShell` in `components/auth/shell.tsx` (one centred column on drifting soft shapes, `.auth-air`; `GlassField` = the glass pill input; `/signup` in 3 steps, `/login` email then password; `Progress` = the pop-up after the last button): `/signup`, `/login`, `/verify-otp`, `/verify-email`, `/forgot-password`, `/reset-password`, `/onboarding`. Session-expired modal (`components/auth/session-expired.tsx`) lives in the student shell; opens on the `auth:expired` window event or `?session=expired`.
  - `(checkout)` group, `CheckoutShell` in `components/checkout/shared.tsx`: `/checkout/[batchId]` (C-01: offers, payer, terms, 10-min seat hold, sticky summary), `/checkout/status` (C-02, polls 3s, 'Still checking' after 60s), `/checkout/success` (C-03, countdown, .ics, invoice, WhatsApp group), `/checkout/failed` (C-04). Mock order/hold/GST logic: `src/lib/checkout.ts` (orders in localStorage; prices GST-inclusive 18%). Test gateway sheet `components/checkout/gateway.tsx`: any UPI pays, `fail@upi` or card `4000 0000 0000 0002` declines, `slow@upi` stays pending. Coupons `PLACED10`, `FIRST500`. Full batches: b4, b13.
  - `(student)` group (Part D, S-01 to S-24): student app under `/dashboard/*` (the guide's `/app/*`). Routes: home (`student/home.tsx`, kept minimal: next class with its hour as the landing's big word, 3 things due soon, 4 course cards; stats, chart and leaderboard are on Progress), `courses` + `courses/[id]` (workspace, the same open stage as the public course page with 8 steps and a floating next-class bar; `?state=revoked`), `schedule` (week/month), `live/[sessionId]` (classroom; `?state=waiting|live|ended|denied`, `?net=weak`), `recordings` + `[id]` (player), `materials`, `assignments` + `[id]`, `tests` + `[id]` + `[id]/result`, `progress`, `doubts` (AI on its own black stage, `components/student/doubt-ai/*`; tutor on the usual light page), `interview`, `resume`, `certificates`, `payments` (refund sheet), `notifications`, `settings`, `support`, `refer`, `profile` (hub for pages outside the 5 mobile tabs). Mock data `src/lib/data.ts` (courses) + `src/lib/student.ts` (sessions, recordings, assignments, tests, certificates, payments, notifications, tickets, referral); student state kept in localStorage via `useStored` (`src/lib/use-now.ts`). Screens in `components/student/*`. Demo password for settings/delete is the login password.
  - `(tutor)` group (Part E, T-01 to T-15): `AppShell role="tutor"` under `/tutor/*`. Routes: home (Today), `courses` + `courses/[id]/edit` (`?preview=1`), `batches` + `new` + `[id]` + `[id]/students`, `sessions/[id]` (Go live setup), `live/[sessionId]` (control room; `?net=drop`), `assignments` + `[id]` (grading; `?new={batchId}`), `tests` + `new` (`?batch=`) + `[id]` (results), `doubts`, `earnings`, `settings`, `menu` (mobile hub). Pending tutors land on `/tutor/pending` (in the `(auth)` group, no app menu). Mock data `src/lib/tutor.ts` (signed-in tutor `ME` = Neha Kapoor); screens in `components/tutor/*`; local edits kept in localStorage (`tutor-*` keys).
  - `(admin)` group (Part F, AD-01 to AD-21): `AppShell role="admin"` under `/admin/*` (noindex). Routes: home (dashboard), `live`, `analytics`, `users` + `[id]`, `tutor-applications` (`?id=`), `tutors`, `team`, `courses` + `[id]/review`, `batches`, `reviews`, `payments` (`?status=`, `?q=`), `refunds`, `coupons`, `payouts`, `content`, `broadcasts`, `support`, `settings`, `audit`, `menu` (mobile hub). Mock data `src/lib/admin.ts`; screens in `components/admin/*` (shared bits in `admin/kit.tsx`, charts in `admin/charts.tsx`). Staff roles owner / manager / support via `ROLE_PERMS`; nav and pages are gated by `Guard` (UI only, the API must enforce). Signed-in staff email in localStorage `admin-staff`; audit log `admin-audit`; row edits `admin-*` keys. Sensitive actions ask for the login password and write an audit entry.
  - Shared and system screens (Part G, SH-01 to SH-08) in `components/system.tsx`: 404 (`app/not-found.tsx`, search goes to `/courses?q=`), error screen with an error code and Try again (every group's `error.tsx` + `app/global-error.tsx`), 403 `AccessDenied` (AppShell shows it when the signed-in role does not match the area; mock session in localStorage `session`, set on email login, cleared on opening `/login`), maintenance (`/maintenance`, plus `MaintenanceGate` in the public, checkout, student and tutor shells while admin Settings > Maintenance is on; admin, auth and `/live/` pages stay open). Share sheet `components/share.tsx` (course, blog, certificate, referral). Review form `components/student/review.tsx` (`ReviewPrompt` from 30% attendance; also on completed courses and certificates). Uploader `components/student/uploader.tsx`. Install prompt `components/install-prompt.tsx` (student shell, phones/tablets, from the 3rd visit, "Not now" snoozes 14 days) with `app/manifest.ts` and `public/icon-*.png`. Platform messages catalog `src/lib/messages.ts`, edited in admin Settings > Templates. Status page URL `STATUS_URL` in `lib/site.ts`.
  - Mock auth (`src/lib/mock-auth.ts`, replaced by the API): login `student@demo.in` / `Demo@1234` (tutor: `tutor@demo.in`, pending tutor: `pending@demo.in`, admin owner: `admin@demo.in`, admin support: `support@demo.in`, same password), OTP `123456`, duplicate email `taken@example.com`, coupon `PLACED10`, demo tokens `?token=demo|expired|used`. Batch picker sends to `/login?next=/checkout/{batchId}`.
  - Forms: Zod schemas in `src/lib/validation.ts` (to be shared with the API). Shared form/UI kit: `components/kit.tsx` (Button, Field, PasswordField, Dialog/bottom sheet, Accordion, toasts, etc.).
  - Fonts: Fredoka + JetBrains Mono; `font-hand` (margin notes) is Fredoka too.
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
