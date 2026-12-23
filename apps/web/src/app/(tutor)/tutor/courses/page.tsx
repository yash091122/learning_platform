import type { Metadata } from "next";
import { TutorCourses } from "@/components/tutor/courses";

export const metadata: Metadata = { title: "My courses" };

export default function Page() {
  return <TutorCourses />;
}
