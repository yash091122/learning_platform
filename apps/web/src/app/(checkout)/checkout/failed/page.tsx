import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentFailed } from "@/components/checkout/results";

export const metadata: Metadata = { title: "Payment failed" };

export default function Page() {
  return (
    <Suspense>
      <PaymentFailed />
    </Suspense>
  );
}
