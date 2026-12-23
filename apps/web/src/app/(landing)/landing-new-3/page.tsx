import type { Metadata } from "next";
import { FurryLanding } from "@/components/jelly-landing/client";

export const metadata: Metadata = {
  title: "New landing preview 3",
  robots: { index: false, follow: false },
};

export default function LandingPreview3Page() {
  return <FurryLanding />;
}
