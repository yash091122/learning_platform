import type { Metadata } from "next";
import { Payments } from "@/components/student/account";
import { PageHead } from "@/components/student/kit";

export const metadata: Metadata = { title: "Payments" };

export default function Page() {
  return (
    <>
      <PageHead title="Payments" note="Receipts, invoices and refunds" />
      <Payments />
    </>
  );
}
