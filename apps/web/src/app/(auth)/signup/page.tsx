import type { Metadata } from "next";
import { Suspense } from "react";
import { SignupForm } from "@/components/auth/forms";
import { AuthSkeleton } from "@/components/auth/shell";

export const metadata: Metadata = { title: "Sign up" };

export default function Page() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <SignupForm />
    </Suspense>
  );
}
