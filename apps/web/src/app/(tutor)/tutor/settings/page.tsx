import type { Metadata } from "next";
import { TutorSettings } from "@/components/tutor/settings";
import { PageHead } from "@/components/student/kit";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <>
      <PageHead
        title="Settings"
        note="Your public profile, payouts and account"
      />
      <TutorSettings />
    </>
  );
}
