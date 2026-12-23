"use client";

import { useEffect } from "react";
import { burstConfetti } from "../motion";

/* Fires one confetti burst from the top-centre when mounted */
export function Confetti() {
  useEffect(() => {
    const t = setTimeout(() => burstConfetti(window.innerWidth / 2, window.innerHeight * 0.3, 48), 300);
    return () => clearTimeout(t);
  }, []);
  return null;
}
