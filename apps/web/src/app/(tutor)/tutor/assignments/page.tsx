import type { Metadata } from "next";
import { Suspense } from "react";
import { AssignmentsHome } from "@/components/tutor/grading";

export const metadata: Metadata = { title: "Assignments" };

export default function Page() {
  return (
    <Suspense fallback={<div className="skeleton h-72 rounded-card" />}>
      <AssignmentsHome />
    </Suspense>
  );
}
