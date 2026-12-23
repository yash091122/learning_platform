import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentSuccess } from "@/components/checkout/results";

export const metadata: Metadata = { title: "Payment successful" };

export default function Page() {
  return (
    <Suspense>
      <PaymentSuccess />
    </Suspense>
  );
}
