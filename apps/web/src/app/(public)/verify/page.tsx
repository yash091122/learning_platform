import type { Metadata } from "next";
import { VerifyForm } from "@/components/site/verify-form";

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
      <div className="mt-8 rounded-[32px] border-[1.5px] border-white bg-white/85 p-6">
        <VerifyForm />
      </div>
    </div>
  );
}
