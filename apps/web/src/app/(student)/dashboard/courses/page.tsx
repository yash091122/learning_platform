import type { Metadata } from "next";
import { CoursesBrowser } from "./browser";

export const metadata: Metadata = { title: "My courses" };

export default function CoursesPage() {
  return <CoursesBrowser />;
}
