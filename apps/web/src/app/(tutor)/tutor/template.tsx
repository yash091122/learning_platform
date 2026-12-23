"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

/* Re-mounts on every navigation: each page springs in with a soft blur. */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.985, filter: "blur(10px)" }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none", transform: "none" } }}
      transition={{ type: "spring", stiffness: 140, damping: 22, mass: 0.9 }}
    >
      {children}
    </motion.div>
  );
}
