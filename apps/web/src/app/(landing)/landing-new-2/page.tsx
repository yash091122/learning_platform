import type { Metadata } from "next";
import { CalmLanding } from "@/components/jelly-landing/client";

export const metadata: Metadata = {
  title: "New landing preview 2",
  robots: { index: false, follow: false },
};

export default function LandingPreview2Page() {
  return <CalmLanding />;
}
