import type { Metadata } from "next";
import { PageHead } from "@/components/student/kit";
import { ProgressView } from "@/components/student/progress";

export const metadata: Metadata = { title: "Progress" };

export default function ProgressPage() {
  return (
    <>
      <PageHead title="Progress" note="Keep the streak going" />
      <ProgressView />
    </>
  );
}
