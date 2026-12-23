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
