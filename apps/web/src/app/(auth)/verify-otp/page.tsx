import type { Metadata } from "next";
import { Suspense } from "react";
import { OtpForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Enter code" };

export default function Page() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <OtpForm />
    </Suspense>
  );
}

function AuthSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-9 w-2/3 rounded-pill" />
      <div className="skeleton h-12 rounded-2xl" />
      <div className="skeleton h-12 rounded-2xl" />
      <div className="skeleton h-14 rounded-pill" />
    </div>
  );
}
