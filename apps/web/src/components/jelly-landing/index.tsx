"use client";

// The landing page, made of jelly. Ported from Jellico by Aryan Rana (7frames_aryan), used with permission.
// One WebGL canvas behind the whole page draws him; the sections tell him where to be. Styles: jelly.css.
import { Bagel_Fat_One, Figtree } from "next/font/google";
import { useEffect, useRef } from "react";
import { NamePlates } from "./components/NamePlates";
import { Nav } from "./components/Nav";
import { font } from "./jelly/font";
import { JellicoProvider } from "./jellico/JellicoProvider";
import { useArrival } from "./jellico/useArrival";
import { useJellico } from "./jellico/useJellico";
import { Footer } from "./sections/Footer";
import { GetJellico } from "./sections/GetJellico";
import { Hero } from "./sections/Hero";
import { HisDay } from "./sections/HisDay";
import { HowHeSplits } from "./sections/HowHeSplits";
import { Questions } from "./sections/Questions";
import { WhoHeCanBe } from "./sections/WhoHeCanBe";
import { YouStayTheBoss } from "./sections/YouStayTheBoss";
import "./jelly.css";

const bagel = Bagel_Fat_One({ weight: "400", subsets: ["latin"], variable: "--font-bagel", preload: true });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
font.fat = bagel.style.fontFamily;

const THEME = ["--milk", "--ink", "--jelly", "--word"];

/** The page owns <html> while it is open: its colours, and whether the opening is over. */
function useOwnPage() {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("jl-on");
    return () => {
      html.classList.remove("jl-on", "open", "light");
      for (const k of THEME) html.style.removeProperty(k);
      history.scrollRestoration = "auto";
    };
  }, []);
}

export default function JellyLanding() {
  useOwnPage();
  return (
    <div className={`jl ${bagel.variable} ${figtree.variable}`}>
      <JellicoProvider>
        <Page />
      </JellicoProvider>
    </div>
  );
}

function Page() {
  const page = useRef<HTMLDivElement>(null),
    { open, broken } = useJellico();
  useArrival(page, open);
  return (
    <div ref={page} className={broken ? "broken" : undefined}>
      <NamePlates />
      <Nav />
      <main>
        <Hero />
        <WhoHeCanBe />
        <HisDay />
        <HowHeSplits />
        <YouStayTheBoss />
        <Questions />
        <GetJellico />
      </main>
      <Footer />
    </div>
  );
}
