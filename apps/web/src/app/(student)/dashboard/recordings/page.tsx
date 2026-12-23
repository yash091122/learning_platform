import type { Metadata } from "next";
import { PageHead } from "@/components/student/kit";
import { RecordingList } from "@/components/student/recordings";

export const metadata: Metadata = { title: "Recordings" };

export default function RecordingsPage() {
  return (
    <>
      <PageHead title="Recordings" note="Every class, ready to rewatch" />
      <RecordingList />
    </>
  );
}
