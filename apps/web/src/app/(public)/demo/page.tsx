import type { Metadata } from "next";
import { DemoList } from "@/components/site/demo";
import { PageHeader } from "@/components/site/shell";

export const metadata: Metadata = {
  title: "Free demo classes",
  description:
    "Sit in on a free live class before you buy. Same tutors, same format, no card needed.",
};

export default function DemoPage() {
  return (
    <>
      <PageHeader
        art="clock"
        note="try before you buy"
        title="Free live demo classes"
        body="Join a real class with a real tutor. No card, no catch. Stay till the end and you get 15% off any course for 48 hours."
      />
      <DemoList />
    </>
  );
}
