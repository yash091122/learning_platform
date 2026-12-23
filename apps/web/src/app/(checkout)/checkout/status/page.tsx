import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentStatus } from "@/components/checkout/results";

export const metadata: Metadata = { title: "Confirming payment" };

export default function Page() {
  return (
    <Suspense>
      <PaymentStatus />
    </Suspense>
  );
}
