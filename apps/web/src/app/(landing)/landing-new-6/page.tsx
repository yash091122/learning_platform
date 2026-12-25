import type { Metadata } from "next";
import { WavesLanding } from "@/components/jelly-landing/client";

export const metadata: Metadata = {
  title: "New landing preview 6",
  robots: { index: false, follow: false },
};

export default function LandingPreview6Page() {
  return <WavesLanding />;
}
