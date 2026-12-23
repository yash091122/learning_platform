import type { Metadata } from "next";
import { PageHeader } from "@/components/site/shell";
import { TutorDirectory } from "@/components/site/tutors";

export const metadata: Metadata = {
  title: "Tutors",
  description:
    "Meet the tutors who teach live placement-prep classes. Every tutor is interviewed and approved before teaching.",
};

export default function TutorsPage() {
  return (
    <>
      <PageHeader
        note="real people, real panels"
        title="Meet your tutors"
        body="Every tutor passes a demo class and a background check before they teach. Most still interview candidates at their day jobs."
      />
      <TutorDirectory />
    </>
  );
}
