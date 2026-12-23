import type { Metadata } from "next";
import { Settings } from "@/components/student/settings";
import { PageHead } from "@/components/student/kit";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <>
      <PageHead
        title="Settings"
        note="Your account, your way"
        back={{ href: "/dashboard/profile", label: "Profile" }}
      />
      <Settings />
    </>
  );
}
