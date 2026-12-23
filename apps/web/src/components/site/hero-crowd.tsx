"use client";

import Image from "next/image";
import { motion, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { Sparkle, Star } from "../illustrations";
import { GazeEyes, type Gaze } from "./gaze";
import { ParallaxItem, useSceneMotion } from "./scene-motion";

type CharacterSpec = {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  slotClass: string;
  depth: number;
  delay: number;
  /** Iris centres and radii in natural image pixels, for cursor tracking */
  eyes: [Gaze, Gaze];
};

const CHARACTERS: CharacterSpec[] = [
  {
    id: "back-cap",
    src: "/hero/back-cap-v2.webp",
    alt: "Student in a yellow cap pointing upward",
    width: 1024,
    height: 1024,
    slotClass:
      "left-[10%] bottom-[13%] z-10 w-[28%] sm:left-[14%] sm:bottom-[15%] sm:w-[23%] lg:left-[15%] lg:bottom-[15%] lg:w-[22%]",
    depth: 10,
    delay: 0.36,
    eyes: [
      { x: 455, y: 394, r: 27.5 },
      { x: 580, y: 407, r: 23.0 },
    ],
  },
  {
    id: "back-center",
    src: "/hero/back-center-v2.webp",
    alt: "Smiling student with sunglasses pushed up on forehead",
    width: 1024,
    height: 1024,
    slotClass:
      "left-[51%] bottom-[20%] z-10 w-[25%] sm:left-[50%] sm:bottom-[21%] sm:w-[20%] lg:left-[50%] lg:bottom-[21%] lg:w-[19%]",
    depth: 8,
    delay: 0.42,
    eyes: [
      { x: 433, y: 406, r: 25.4 },
      { x: 590, y: 408, r: 24.3 },
    ],
  },
  {
    id: "far-right",
    src: "/hero/far-right-v2.webp",
    alt: "Cheerful student in an orange jacket",
    width: 400,
    height: 400,
    slotClass:
      "right-[0%] bottom-[0%] z-10 w-[28%] sm:right-[1%] sm:bottom-[0%] sm:w-[24%] lg:right-[2%] lg:bottom-[0%] lg:w-[22%]",
    depth: 12,
    delay: 0.46,
    eyes: [
      { x: 172, y: 160, r: 11.0 },
      { x: 227, y: 151, r: 11.0 },
    ],
  },
  {
    id: "left-guy",
    src: "/hero/left-guy-v2.webp",
    alt: "Student in dark glasses pointing upward on the left",
    width: 864,
    height: 1152,
    slotClass:
      "left-[-1%] bottom-[-5%] z-20 w-[32%] sm:left-[-1%] sm:bottom-[-5%] sm:w-[27%] lg:left-[0%] lg:bottom-[-5%] lg:w-[25%]",
    depth: 20,
    delay: 0.28,
    eyes: [
      { x: 407, y: 412, r: 14.2 },
      { x: 509, y: 410, r: 14.0 },
    ],
  },
  {
    id: "mid-girl",
    src: "/hero/mid-girl-v2.webp",
    alt: "Smiling student with curly hair",
    width: 1024,
    height: 1024,
    slotClass:
      "left-[16%] bottom-[-5%] z-20 w-[31%] sm:left-[20%] sm:bottom-[-5%] sm:w-[26%] lg:left-[21%] lg:bottom-[-5%] lg:w-[24%]",
    depth: 22,
    delay: 0.32,
    eyes: [
      { x: 445, y: 390, r: 21.2 },
      { x: 583, y: 390, r: 24.0 },
    ],
  },
  {
    id: "right-glasses",
    src: "/hero/right-glasses-v2.webp",
    alt: "Student in round glasses and backpack pointing upward",
    width: 864,
    height: 1152,
    slotClass:
      "right-[8%] bottom-[-5%] z-20 w-[32%] sm:right-[13%] sm:bottom-[-5%] sm:w-[27%] lg:right-[14%] lg:bottom-[-5%] lg:w-[25%]",
    depth: 22,
    delay: 0.34,
    eyes: [
      { x: 372, y: 424, r: 21.1 },
      { x: 493, y: 432, r: 19.8 },
    ],
  },
  {
    id: "front-girl",
    src: "/hero/front-girl-v2.webp",
    alt: "Student in pink glasses pointing forward in the center",
    width: 1024,
    height: 1024,
    slotClass:
      "left-[47%] -translate-x-1/2 bottom-[-7%] z-30 w-[36%] sm:left-[47%] sm:bottom-[-6%] sm:w-[30%] lg:left-[47%] lg:bottom-[-6%] lg:w-[28%]",
    depth: 32,
    delay: 0.2,
    eyes: [
      { x: 451, y: 358, r: 20.2 },
      { x: 587, y: 361, r: 22.0 },
    ],
  },
];

export function HeroCrowd() {
  const stageRef = useRef<HTMLDivElement>(null);
  const { px, py, cursorX, cursorY, scrollYProgress, reduce } =
    useSceneMotion(stageRef);

  const scrollBack = useTransform(scrollYProgress, [0, 1], [12, -16]);
  const scrollFront = useTransform(scrollYProgress, [0, 1], [24, -28]);

  return (
    <div
      ref={stageRef}
      className="relative mx-auto mt-1 w-full max-w-[1220px] select-none sm:-mt-2"
    >
      {/* Warm sunlit glow matching the peach/violet theme (unclipped radial fade) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-[4%] bottom-[-6%] top-[6%] -z-10 rounded-full bg-[radial-gradient(ellipse_70%_70%_at_50%_65%,var(--color-brand-soft)_0%,rgb(233_234_253/0.45)_45%,transparent_72%)]"
      />

      {/* Floating decorative stars with parallax */}
      <ParallaxItem
        depth={-18}
        px={px}
        py={py}
        reduce={reduce}
        className="pointer-events-none absolute left-[4%] top-[6%] z-20 hidden sm:block"
      >
        <Star className="h-8 w-8 lg:h-10 lg:w-10" />
      </ParallaxItem>
      <ParallaxItem
        depth={-22}
        px={px}
        py={py}
        reduce={reduce}
        className="pointer-events-none absolute right-[6%] top-[4%] z-20 hidden sm:block"
      >
        <Sparkle className="h-6 w-6 lg:h-7 lg:w-7" delay={400} />
      </ParallaxItem>
      <ParallaxItem
        depth={14}
        px={px}
        py={py}
        reduce={reduce}
        className="pointer-events-none absolute left-[28%] top-[2%] z-20 hidden md:block"
      >
        <Sparkle className="h-4 w-4" delay={900} />
      </ParallaxItem>

      {/* Responsive crowd aspect stage with seamless bottom mask dissolve */}
      <div className="relative -ml-[6%] aspect-[16/8.4] w-[112%] overflow-hidden [mask-image:linear-gradient(to_bottom,black_82%,transparent_100%)] sm:ml-0 sm:aspect-[16/6.4] sm:w-full lg:aspect-[16/5.8]">
        {CHARACTERS.map((char) => (
          <CrowdMember
            key={char.id}
            char={char}
            px={px}
            py={py}
            scrollY={char.depth > 24 ? scrollFront : scrollBack}
            cursorX={cursorX}
            cursorY={cursorY}
            reduce={reduce}
          />
        ))}
      </div>
    </div>
  );
}

function CrowdMember({
  char,
  px,
  py,
  scrollY,
  cursorX,
  cursorY,
  reduce,
}: {
  char: CharacterSpec;
  px: MotionValue<number>;
  py: MotionValue<number>;
  scrollY: MotionValue<number>;
  cursorX: MotionValue<number>;
  cursorY: MotionValue<number>;
  reduce: boolean;
}) {
  return (
    <div className={`absolute ${char.slotClass}`}>
      <motion.div
        initial={reduce ? false : { y: 56, opacity: 0, scale: 0.94 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{
          type: "spring",
          stiffness: 120,
          damping: 18,
          delay: char.delay,
        }}
      >
        <ParallaxItem
          depth={char.depth}
          px={px}
          py={py}
          scrollY={scrollY}
          scrollFactor={0.35}
          reduce={reduce}
          className="relative w-full"
        >
          <div
            className={`relative w-full ${char.depth < 15 ? "[mask-image:linear-gradient(to_bottom,black_70%,transparent_98%)]" : ""}`}
            style={{ aspectRatio: `${char.width} / ${char.height}` }}
          >
            <Image
              src={char.src}
              alt={char.alt}
              width={char.width}
              height={char.height}
              priority
              sizes="(max-width: 640px) 44vw, (max-width: 1024px) 30vw, 28vw"
              className="pointer-events-none block h-full w-full object-contain drop-shadow-[0_18px_28px_rgb(43_45_51/0.16)]"
            />
            {!reduce && (
              <GazeEyes
                src={char.src}
                width={char.width}
                height={char.height}
                eyes={char.eyes}
                cursorX={cursorX}
                cursorY={cursorY}
              />
            )}
          </div>
        </ParallaxItem>
      </motion.div>
    </div>
  );
}
