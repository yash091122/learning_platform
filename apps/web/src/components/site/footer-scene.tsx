"use client";

import Image from "next/image";
import { motion, useTransform } from "motion/react";
import { useRef } from "react";
import { Sparkle } from "../illustrations";
import { ParallaxItem, useSceneMotion } from "./scene-motion";

const BIRDS = [
  { x: "8%", y: "14%", w: 32, opacity: 0.28 },
  { x: "18%", y: "24%", w: 22, opacity: 0.2 },
  { x: "34%", y: "34%", w: 26, opacity: 0.22 },
  { x: "54%", y: "12%", w: 34, opacity: 0.3 },
  { x: "61%", y: "22%", w: 24, opacity: 0.22 },
];

export function FooterScene() {
  const stageRef = useRef<HTMLDivElement>(null);
  const { px, py, scrollYProgress, reduce } = useSceneMotion(stageRef);

  const scrollFar = useTransform(scrollYProgress, [0, 1], [-18, 12]);
  const scrollMid = useTransform(scrollYProgress, [0, 1], [-12, 16]);
  const scrollFront = useTransform(scrollYProgress, [0, 1], [10, -18]);

  return (
    <div
      ref={stageRef}
      className="relative w-full select-none overflow-hidden"
    >
      {/* Distant sky birds moving on opposite depth parallax */}
      <ParallaxItem
        depth={-14}
        px={px}
        py={py}
        scrollY={scrollFar}
        scrollFactor={0.45}
        reduce={reduce}
        className="pointer-events-none absolute inset-0 z-10"
      >
        {BIRDS.map((b, i) => (
          <svg
            key={i}
            viewBox="0 0 60 22"
            aria-hidden
            className="absolute text-ink"
            style={{
              left: b.x,
              top: b.y,
              width: b.w,
              opacity: b.opacity,
            }}
          >
            <path
              d="M2 15 Q14 2 30 13 Q45 3 58 10 Q44 9 30 17 Q15 8 2 15 Z"
              fill="currentColor"
            />
          </svg>
        ))}
        <Sparkle className="absolute left-[25%] top-[18%] hidden h-5 w-5 sm:block" />
        <Sparkle className="absolute left-[46%] top-[8%] h-4 w-4" delay={500} />
      </ParallaxItem>

      {/* Responsive park meadow stage (full-bleed meadow + tree, centered content guide) */}
      <div className="relative h-[290px] w-full sm:h-[400px] lg:h-[470px]">
        {/* Warm sunlit meadow hills dissolving seamlessly edge-to-edge into the sunset footer below */}
        <ParallaxItem
          depth={8}
          px={px}
          py={py}
          scrollY={scrollMid}
          scrollFactor={0.25}
          reduce={reduce}
          className="pointer-events-none absolute inset-x-[-6%] bottom-[-2%] z-10 h-[36%] [mask-image:linear-gradient(to_bottom,black_62%,transparent_100%)] sm:h-[34%]"
        >
          <svg
            viewBox="0 0 1440 220"
            preserveAspectRatio="none"
            aria-hidden
            className="h-full w-full"
          >
            <defs>
              <linearGradient id="meadowBack" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(198 206 102)" stopOpacity="0.92" />
                <stop offset="65%" stopColor="rgb(174 184 82)" stopOpacity="0.92" />
                <stop offset="100%" stopColor="rgb(245 172 104)" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="meadowFront" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(142 168 68)" />
                <stop offset="58%" stopColor="rgb(130 154 62)" />
                <stop offset="100%" stopColor="rgb(245 172 104)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0 78 Q340 16 740 58 T1440 34 L1440 220 L0 220 Z"
              fill="url(#meadowBack)"
            />
            <path
              d="M0 105 Q410 52 840 94 T1440 76 L1440 220 L0 220 Z"
              fill="url(#meadowFront)"
            />
          </svg>
        </ParallaxItem>

        {/* Sunlit full-height tree sized by height so canopy through base stays unclipped */}
        <ParallaxItem
          depth={14}
          px={px}
          py={py}
          scrollY={scrollMid}
          scrollFactor={0.4}
          reduce={reduce}
          className="pointer-events-none absolute bottom-0 right-[-10%] top-[3%] z-20 sm:right-[-3%] lg:right-0"
        >
          <Image
            src="/footer/footer-tree-v3.webp"
            alt=""
            aria-hidden
            width={818}
            height={1268}
            sizes="(max-width: 640px) 45vw, 25vw"
            className="h-full w-auto object-contain object-bottom [mask-image:linear-gradient(to_bottom,black_88%,transparent_100%)]"
          />
        </ParallaxItem>

        <div className="relative mx-auto h-full max-w-[1360px]">
          {/* Books & green apple on bottom-left */}
          <ParallaxItem
            depth={26}
            px={px}
            py={py}
            scrollY={scrollFront}
            scrollFactor={0.35}
            reduce={reduce}
            className="pointer-events-none absolute bottom-[6%] left-[2%] z-30 hidden w-[19%] sm:block sm:left-[5%] md:w-[15%] lg:left-[7%] lg:w-[13%]"
          >
            <Image
              src="/footer/footer-books-v2.webp"
              alt="Stacked textbooks with a green apple"
              width={368}
              height={222}
              sizes="15vw"
              className="h-auto w-full object-contain drop-shadow-[0_12px_18px_rgb(43_45_51/0.22)]"
            />
          </ParallaxItem>

          {/* Coffee cup on bottom-right beside the laptop */}
          <ParallaxItem
            depth={25}
            px={px}
            py={py}
            scrollY={scrollFront}
            scrollFactor={0.35}
            reduce={reduce}
            className="pointer-events-none absolute bottom-[7%] right-[14%] z-30 hidden w-[7%] sm:block lg:right-[21%] lg:w-[5.2%]"
          >
            <Image
              src="/footer/footer-coffee-v2.webp"
              alt=""
              aria-hidden
              width={140}
              height={148}
              sizes="6vw"
              className="h-auto w-full object-contain drop-shadow-[0_10px_14px_rgb(43_45_51/0.2)]"
            />
          </ParallaxItem>

          {/* Center trio of 3 Pixar students sitting with laptop */}
          <div className="absolute bottom-[5%] left-1/2 z-30 w-[86%] -translate-x-1/2 sm:bottom-[6%] sm:w-[60%] md:w-[52%] lg:w-[44%]">
            <motion.div
              initial={reduce ? false : { y: 36, opacity: 0, scale: 0.96 }}
              whileInView={{ y: 0, opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ type: "spring", stiffness: 130, damping: 19 }}
            >
              <ParallaxItem
                depth={20}
                px={px}
                py={py}
                scrollY={scrollFront}
                scrollFactor={0.4}
                reduce={reduce}
                className="relative w-full"
              >
                <div
                  className="relative w-full"
                  style={{ aspectRatio: "1120 / 662" }}
                >
                  <Image
                    src="/footer/footer-trio-v2.webp"
                    alt="Three students sitting together with a laptop"
                    width={1120}
                    height={662}
                    sizes="(max-width: 640px) 86vw, (max-width: 1024px) 56vw, 44vw"
                    className="pointer-events-none block h-full w-full object-contain drop-shadow-[0_18px_26px_rgb(43_45_51/0.24)]"
                  />
                </div>
              </ParallaxItem>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
