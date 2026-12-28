import type { Metadata } from "next";
import { Suspense } from "react";
import { OnboardingFlow } from "@/components/auth/onboarding";
import { AuthSkeleton } from "@/components/auth/shell";

export const metadata: Metadata = { title: "Set up your account" };

export default function Page() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <OnboardingFlow />
    </Suspense>
  );
}
