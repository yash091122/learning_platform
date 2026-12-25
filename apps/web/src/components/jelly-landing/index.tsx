"use client";

// The landing page, made of jelly. Ported from Jellico by Aryan Rana (7frames_aryan), used with permission.
// One WebGL canvas behind the whole page draws him; the sections tell him where to be. Styles: jelly.css.
import { Bagel_Fat_One, Figtree, Fredoka, JetBrains_Mono } from "next/font/google";
import { useEffect, useLayoutEffect, useRef } from "react";
import { Liquid } from "./components/Goo";
import { NamePlates } from "./components/NamePlates";
import { Nav } from "./components/Nav";
import { CALM, DAY, DOTS, FACE, FURRY, NERVES, NIGHT, PLAYFUL, WAVES, useVariant, VariantContext, type Variant } from "./content/variant";
import { dress } from "./jelly/flavours";
import { font } from "./jelly/font";
import { JellicoProvider } from "./jellico/JellicoProvider";
import { useArrival } from "./jellico/useArrival";
import { useJellico } from "./jellico/useJellico";
import { Footer } from "./sections/Footer";
import { GetJellico } from "./sections/GetJellico";
import { Hero } from "./sections/Hero";
import { HisDay } from "./sections/HisDay";
import { HowHeSplits } from "./sections/HowHeSplits";
import { MeetTutors } from "./sections/MeetTutors";
import { PickCourse } from "./sections/PickCourse";
import { Questions } from "./sections/Questions";
import { StartingSoon } from "./sections/StartingSoon";
import { WhoHeCanBe } from "./sections/WhoHeCanBe";
import { YouStayTheBoss } from "./sections/YouStayTheBoss";
import "./jelly.css";
import "./calm.css";
import "./fur.css";

const bagel = Bagel_Fat_One({ weight: "400", subsets: ["latin"], variable: "--font-bagel", preload: true });
/* Bold lettering on /landing-new-3 and -4. Variable weight, 300 to 700. */
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka", preload: false });
/* Headings and the big word on /landing-new-5. */
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-head", preload: false });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

const THEME = ["--milk", "--ink", "--jelly", "--word"];

/** Colours and lettering for the drawing code. A layout effect, so it is done before the stage is built. */
function useDress({ calm, fur, glass, face }: Variant) {
  useLayoutEffect(() => {
    dress({ calm, fur });
    const jakarta = () => getComputedStyle(document.documentElement).getPropertyValue("--font-jakarta");
    font.fat = calm ? jakarta() : (face ? mono : glass ? fredoka : bagel).style.fontFamily;
    font.weight = calm || face ? 800 : glass ? 700 : 400;
  }, [calm, fur, glass, face]);
}

let fresh = true;

/** A refresh starts at the top, even when the address still points at a section. Links from elsewhere keep their section. */
function useTopOnReload() {
  useLayoutEffect(() => {
    const [load] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (fresh && load?.type === "reload" && new URL(load.name).pathname === location.pathname) {
      history.scrollRestoration = "manual";
      history.replaceState(history.state, "", location.pathname + location.search);
      scrollTo({ top: 0, behavior: "instant" });
    }
    fresh = false;
  }, []);
}

/** The page owns <html> while it is open: its colours, and whether the opening is over. */
function useOwnPage() {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("jl-on");
    return () => {
      html.classList.remove("jl-on", "open", "light", "red");
      for (const k of THEME) html.style.removeProperty(k);
      history.scrollRestoration = "auto";
    };
  }, []);
}

function Landing({ variant }: { variant: Variant }) {
  useDress(variant);
  useOwnPage();
  useTopOnReload();
  return (
    <VariantContext value={variant}>
      <div className={`jl ${variant.calm ? "calm" : variant.fur ? "fur" : variant.dots ? "dots" : ""} ${variant.glass ? "glass" : ""} ${variant.face ? "face" : ""} ${variant.backdrop === "waves" ? "sea" : ""} ${variant.grains ?? ""} ${bagel.variable} ${fredoka.variable} ${mono.variable} ${figtree.variable}`}>
        {variant.glass && <Liquid />}
        <JellicoProvider>
          <Page />
        </JellicoProvider>
      </div>
    </VariantContext>
  );
}

export default function JellyLanding() {
  return <Landing variant={PLAYFUL} />;
}

export function FurryLanding() {
  return <Landing variant={FURRY} />;
}

export function ParticleLanding() {
  return <Landing variant={DOTS} />;
}

export function FaceLanding() {
  return <Landing variant={FACE} />;
}

export function WavesLanding() {
  return <Landing variant={WAVES} />;
}

export function NervesLanding() {
  return <Landing variant={NERVES} />;
}

export function NightLanding() {
  return <Landing variant={NIGHT} />;
}

export function DayLanding() {
  return <Landing variant={DAY} />;
}

export function CalmLanding() {
  return <Landing variant={CALM} />;
}

function Page() {
  const page = useRef<HTMLDivElement>(null),
    { open, broken } = useJellico(),
    { calm, face } = useVariant();
  useArrival(page, open);
  return (
    <div ref={page} className={broken ? "broken" : undefined}>
      <NamePlates />
      <Nav />
      <main>
        <Hero />
        <WhoHeCanBe />
        {calm && <StartingSoon />}
        {face && <PickCourse />}
        <HisDay />
        <HowHeSplits />
        <YouStayTheBoss />
        {calm && <MeetTutors />}
        <Questions />
        <GetJellico />
      </main>
      <Footer />
    </div>
  );
}
