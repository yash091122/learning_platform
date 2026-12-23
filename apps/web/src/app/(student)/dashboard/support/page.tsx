import type { Metadata } from "next";
import { Support } from "@/components/student/help";
import { PageHead } from "@/components/student/kit";

export const metadata: Metadata = { title: "Help and support" };

export default function Page() {
  return (
    <>
      <PageHead
        title="Help and support"
        note="We usually reply within a day"
        back={{ href: "/dashboard/profile", label: "Profile" }}
      />
      <Support />
    </>
  );
}
