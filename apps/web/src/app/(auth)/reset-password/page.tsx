import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetForm } from "@/components/auth/forms";
import { AuthSkeleton } from "@/components/auth/shell";

export const metadata: Metadata = { title: "Reset password" };

export default function Page() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <ResetForm />
    </Suspense>
  );
}
