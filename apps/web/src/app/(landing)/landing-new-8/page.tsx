import type { Metadata } from "next";
import { NightLanding } from "@/components/jelly-landing/client";

export const metadata: Metadata = {
  title: "New landing preview 8",
  robots: { index: false, follow: false },
};

export default function LandingPreview8Page() {
  return <NightLanding />;
}
