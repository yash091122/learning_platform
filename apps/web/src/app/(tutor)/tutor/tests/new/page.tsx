import type { Metadata } from "next";
import { Suspense } from "react";
import { TestBuilder } from "@/components/tutor/tests";

export const metadata: Metadata = { title: "New test" };

export default function Page() {
  return (
    <Suspense fallback={<div className="skeleton h-96 rounded-card" />}>
      <TestBuilder />
    </Suspense>
  );
}
