import type { Metadata } from "next";
import { DayLanding } from "@/components/jelly-landing/client";

export const metadata: Metadata = {
  title: "New landing preview 9",
  robots: { index: false, follow: false },
};

export default function LandingPreview9Page() {
  return <DayLanding />;
}
