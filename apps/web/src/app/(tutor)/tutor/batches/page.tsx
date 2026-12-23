import type { Metadata } from "next";
import { TutorBatches } from "@/components/tutor/batches";

export const metadata: Metadata = { title: "Batches" };

export default function Page() {
  return <TutorBatches />;
}
