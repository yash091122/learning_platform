import type { Metadata } from "next";
import { Notifications } from "@/components/student/account";
import { PageHead } from "@/components/student/kit";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return (
    <>
      <PageHead title="Notifications" note="Everything that happened lately" />
      <Notifications />
    </>
  );
}
