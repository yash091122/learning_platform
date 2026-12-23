"use client";

import dynamic from "next/dynamic";

/* The jelly needs the browser (WebGL, window size, motion settings), so the page is drawn there only. */
export const JellyLanding = dynamic(() => import("./index"), { ssr: false });
