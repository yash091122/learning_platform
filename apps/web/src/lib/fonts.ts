import { Fredoka, JetBrains_Mono } from "next/font/google";

/* Same lettering as the landing: Fredoka for everything you read, JetBrains Mono for headings. */
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-head" });

export const fontVars = `${fredoka.variable} ${mono.variable}`;
