import type { Metadata } from "next";
import { ParticleLanding } from "@/components/jelly-landing/client";

export const metadata: Metadata = {
  title: "New landing preview 4",
  robots: { index: false, follow: false },
};

export default function LandingPreview4Page() {
  return <ParticleLanding />;
}
