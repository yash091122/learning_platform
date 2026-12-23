import type { Metadata } from "next";
import { Refer } from "@/components/student/help";
import { PageHead } from "@/components/student/kit";

export const metadata: Metadata = { title: "Refer and earn" };

export default function Page() {
  return (
    <>
      <PageHead
        title="Refer and earn"
        note="Learning is better with friends"
        back={{ href: "/dashboard/profile", label: "Profile" }}
      />
      <Refer />
    </>
  );
}
