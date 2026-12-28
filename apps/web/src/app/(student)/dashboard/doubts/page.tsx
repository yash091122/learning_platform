import type { Metadata } from "next";
import { Doubts } from "@/components/student/doubts";

export const metadata: Metadata = { title: "Doubts" };

export default function DoubtsPage() {
  return <Doubts />;
}
