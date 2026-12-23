import type { Metadata } from "next";
import { Suspense } from "react";
import { TutorApplications } from "@/components/admin/tutors";

export const metadata: Metadata = { title: "Tutor applications" };

export default function Page() {
  return (
    <Suspense fallback={<div className="skeleton h-80 rounded-card" />}>
      <TutorApplications />
    </Suspense>
  );
}
