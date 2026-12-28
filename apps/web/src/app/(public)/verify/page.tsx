import type { Metadata } from "next";
import { VerifyForm } from "@/components/site/verify-form";
import { Glass } from "@/components/glass";

export const metadata: Metadata = {
  title: "Verify a certificate",
  description: "Check that a certificate is genuine using its certificate ID.",
};

export default function VerifyIndex() {
  return (
    <div className="mx-auto max-w-xl px-5 pt-8 sm:px-8">
      <p className="font-hand text-2xl text-brand-deep">
        for recruiters &amp; colleges
      </p>
      <h1 className="mt-2 text-[clamp(2.2rem,1.5rem+3vw,3.4rem)] font-extrabold leading-none tracking-[-0.04em]">
        Verify a certificate
      </h1>
      <p className="mt-4 text-lg text-ink/70">
        Enter the ID printed at the bottom of the certificate.
      </p>
      <div className="wob relative mt-8 rounded-[32px] p-6">
        <Glass most={32} />
        <VerifyForm />
      </div>
    </div>
  );
}
