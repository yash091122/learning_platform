import type { Metadata } from "next";
import { Certificates } from "@/components/student/account";
import { PageHead } from "@/components/student/kit";

export const metadata: Metadata = { title: "Certificates" };

export default function Page() {
  return (
    <>
      <PageHead title="Certificates" note="Proof of your hard work" />
      <Certificates />
    </>
  );
}
