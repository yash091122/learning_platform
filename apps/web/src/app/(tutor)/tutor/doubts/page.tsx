import type { Metadata } from "next";
import { TutorDoubts } from "@/components/tutor/doubts";

export const metadata: Metadata = { title: "Doubts" };

export default function Page() {
  return <TutorDoubts />;
}
