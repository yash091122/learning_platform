import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyEmail } from "@/components/auth/forms";
import { AuthSkeleton } from "@/components/auth/shell";

export const metadata: Metadata = { title: "Verify your email" };

export default function Page() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <VerifyEmail />
    </Suspense>
  );
}
