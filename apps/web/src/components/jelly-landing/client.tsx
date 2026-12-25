"use client";

import dynamic from "next/dynamic";

/* The jelly needs the browser (WebGL, window size, motion settings), so the page is drawn there only. */
export const JellyLanding = dynamic(() => import("./index"), { ssr: false });
/* With the furry mascots and liquid glass, on /landing-new-3. */
export const FurryLanding = dynamic(() => import("./index").then((m) => m.FurryLanding), { ssr: false });
/* The calmer version, on /landing-new-2. */
export const CalmLanding = dynamic(() => import("./index").then((m) => m.CalmLanding), { ssr: false });
/* The original, with him made of particles, on /landing-new-4. */
export const ParticleLanding = dynamic(() => import("./index").then((m) => m.ParticleLanding), { ssr: false });
/* The same, with a student at the top and the icons circling round their head, on /landing-new-5. */
export const FaceLanding = dynamic(() => import("./index").then((m) => m.FaceLanding), { ssr: false });
/* The same in front of moving red waves, on /landing-new-6. */
export const WavesLanding = dynamic(() => import("./index").then((m) => m.WavesLanding), { ssr: false });
/* The same in front of red threads on white, on /landing-new-7. */
export const NervesLanding = dynamic(() => import("./index").then((m) => m.NervesLanding), { ssr: false });
/* The same by night, with the student and the icons made of grains of light, on /landing-new-8. */
export const NightLanding = dynamic(() => import("./index").then((m) => m.NightLanding), { ssr: false });
/* That by day, on /landing-new-9. */
export const DayLanding = dynamic(() => import("./index").then((m) => m.DayLanding), { ssr: false });
