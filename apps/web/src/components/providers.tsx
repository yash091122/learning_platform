"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import "@/lib/gsap"; // registers GSAP plugins once on the client
import { OfflineBanner, ToastProvider } from "./kit";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 380, damping: 32 }}>
      <ToastProvider>
        {children}
        <OfflineBanner />
      </ToastProvider>
    </MotionConfig>
  );
}
