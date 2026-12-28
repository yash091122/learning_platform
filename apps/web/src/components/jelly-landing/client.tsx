"use client";

import dynamic from "next/dynamic";

/* It needs the browser (WebGL, window size, motion settings), so the page is drawn there only. */
export const DayLanding = dynamic(() => import("./index"), { ssr: false });
