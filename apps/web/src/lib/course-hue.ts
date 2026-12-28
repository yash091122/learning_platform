/* Every kind of course has a colour of its own, the same one everywhere: soft on the card, stronger in its corner, deep under white lettering.
   Kept here and not in globals.css because the landing hands them to WebGL; the pages take them as `--hue-*` (hueVars). */

import type { CSSProperties } from "react";
import type { Category } from "./catalog";

type RGB = [number, number, number];
/** `glow` is the neighbouring colour `main` runs into; white on `deep` reads at 4.5:1 or better.
   A card that is pointed at fills with `flood`, with words in `over`. `sun` and `leaf` are the shapes on its cover. */
export type Hue = Record<"base" | "soft" | "main" | "glow" | "deep" | "flood" | "over" | "sun" | "leaf", string>;

/** Filled with its own deep colour under white words, unless it says otherwise: a deep yellow would be brown, and a whole screen of deep red is tiring. */
const hue = (h: Omit<Hue, "flood" | "over"> & { flood?: string; over?: string }): Hue => ({ flood: h.deep, over: "#ffffff", ...h });

export const HUES: Record<Category, Hue> = {
  DSA: hue({ base: "#fff4f3", soft: "#ffb9b6", main: "#ff7373", glow: "#ff93a0", deep: "#cd3535", flood: "#ffb4b0", over: "#1a0509", sun: "#ffc247", leaf: "#e86bb0" }),
  Aptitude: hue({ base: "#fff9ec", soft: "#ffe0a3", main: "#ffbd52", glow: "#ff9f6b", deep: "#b35900", flood: "#ffb02e", over: "#1a0509", sun: "#ff6b63", leaf: "#35bfa4" }),
  "Core CS": hue({ base: "#f2f6ff", soft: "#bcd2ff", main: "#7099ff", glow: "#9c8bff", deep: "#315fce", sun: "#ffc247", leaf: "#4fd0c0" }),
  "System Design": hue({ base: "#effbf5", soft: "#b0ebd0", main: "#55cc9c", glow: "#4ecbd0", deep: "#17795a", sun: "#ffc247", leaf: "#4c9bf5" }),
  "HR & Behavioral": hue({ base: "#f8f4ff", soft: "#d8c8ff", main: "#a586fa", glow: "#e096f2", deep: "#6b47cb", sun: "#ffc247", leaf: "#3cc4a6" }),
  Resume: hue({ base: "#eefafd", soft: "#aee6f2", main: "#4fc3dc", glow: "#74a8ff", deep: "#0f7189", sun: "#ff8fc0", leaf: "#ffc247" }),
  "Company-specific": hue({ base: "#fff3fb", soft: "#f8c5e8", main: "#e57cc5", glow: "#b48cff", deep: "#a52d82", sun: "#ffc247", leaf: "#7d7bf2" }),
};

export const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;

export const hueVars = (hue: Hue) => Object.fromEntries(Object.entries(hue).map(([k, v]) => [`--hue-${k}`, v])) as CSSProperties;

/** The student's courses have topics of their own. */
export const hueOf = (category: string) => HUES[category as Category] ?? HUES[category === "Interviews" ? "HR & Behavioral" : "DSA"];
