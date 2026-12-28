import type { Metadata } from "next";
import { Suspense } from "react";
import { OtpForm } from "@/components/auth/forms";
import { AuthSkeleton } from "@/components/auth/shell";

export const metadata: Metadata = { title: "Enter code" };

export default function Page() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <OtpForm />
    </Suspense>
  );
}
