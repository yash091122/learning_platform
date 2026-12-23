import type { Metadata } from "next";
import { MockInterview } from "@/components/student/ai-tools";
import { PageHead } from "@/components/student/kit";

export const metadata: Metadata = { title: "AI mock interview" };

export default function InterviewPage() {
  return (
    <>
      <PageHead
        title="Mock interview"
        note="Practise with an AI interviewer"
        back={{ href: "/dashboard/doubts", label: "Doubts" }}
      />
      <MockInterview />
    </>
  );
}
