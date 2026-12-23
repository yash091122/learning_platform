import type { Metadata } from "next";
import { BatchCreator } from "@/components/tutor/batch-creator";

export const metadata: Metadata = { title: "Create a batch" };

export default function Page() {
  return <BatchCreator />;
}
