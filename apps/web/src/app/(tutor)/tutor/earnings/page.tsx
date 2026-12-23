import type { Metadata } from "next";
import { TutorEarnings } from "@/components/tutor/earnings";

export const metadata: Metadata = { title: "Earnings" };

export default function Page() {
  return <TutorEarnings />;
}
