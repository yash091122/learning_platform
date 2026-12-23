import type { Metadata } from "next";
import { TutorToday } from "@/components/tutor/today";

export const metadata: Metadata = { title: "Today" };

export default function Page() {
  return <TutorToday />;
}
