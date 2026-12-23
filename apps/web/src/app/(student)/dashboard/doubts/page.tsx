import type { Metadata } from "next";
import { Doubts } from "@/components/student/doubts";
import { PageHead } from "@/components/student/kit";

export const metadata: Metadata = { title: "Doubts" };

export default function DoubtsPage() {
  return (
    <>
      <PageHead
        title="Doubts"
        note="Ask the AI any time, or send it to your tutor"
      />
      <Doubts />
    </>
  );
}
