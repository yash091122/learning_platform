import type { Metadata } from "next";
import { ResumeReview } from "@/components/student/ai-tools";
import { PageHead } from "@/components/student/kit";

export const metadata: Metadata = { title: "AI resume review" };

export default function ResumePage() {
  return (
    <>
      <PageHead
        title="Resume review"
        note="ATS score and fixes for your target role"
        back={{ href: "/dashboard/doubts", label: "Doubts" }}
      />
      <ResumeReview />
    </>
  );
}
