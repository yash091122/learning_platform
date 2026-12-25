import type { Metadata } from "next";
import { NervesLanding } from "@/components/jelly-landing/client";

export const metadata: Metadata = {
  title: "New landing preview 7",
  robots: { index: false, follow: false },
};

export default function LandingPreview7Page() {
  return <NervesLanding />;
}
