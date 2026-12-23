import type { Metadata } from "next";
import { TutorTests } from "@/components/tutor/tests";

export const metadata: Metadata = { title: "Tests" };

export default function Page() {
  return <TutorTests />;
}
