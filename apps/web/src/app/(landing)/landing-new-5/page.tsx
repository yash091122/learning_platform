import type { Metadata } from "next";
import { FaceLanding } from "@/components/jelly-landing/client";

export const metadata: Metadata = {
  title: "New landing preview 5",
  robots: { index: false, follow: false },
};

export default function LandingPreview5Page() {
  return <FaceLanding />;
}
