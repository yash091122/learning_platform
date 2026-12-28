import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotForm } from "@/components/auth/forms";
import { AuthSkeleton } from "@/components/auth/shell";

export const metadata: Metadata = { title: "Forgot password" };

export default function Page() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <ForgotForm />
    </Suspense>
  );
}
