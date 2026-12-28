import type { Metadata } from "next";
import { ButtonLink } from "@/components/kit";
import { VerifyForm } from "@/components/site/verify-form";
import { CheckIcon } from "@/components/icons";
import { CERTIFICATES } from "@/lib/catalog";
import { BRAND } from "@/lib/site";
import { Suspense } from "react";
import Loading from "@/app/(public)/loading";
import { Glass } from "@/components/glass";

export function generateStaticParams() {
  return Object.keys(CERTIFICATES).map((certId) => ({ certId }));
}

export const metadata: Metadata = {
  title: "Certificate check",
  robots: { index: false },
};

const fmt = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));

export default function VerifyPage({ params }: PageProps<"/verify/[certId]">) {
  return (
    <Suspense fallback={<Loading />}>
      <VerifyPageBody params={params} />
    </Suspense>
  );
}

/* Reads the URL params inside Suspense so the route shell stays shared and navigation is instant. */
async function VerifyPageBody({
  params,
}: Pick<PageProps<"/verify/[certId]">, "params">) {
  const id = decodeURIComponent((await params).certId).toUpperCase();
  const cert = CERTIFICATES[id];

  return (
    <div className="mx-auto max-w-2xl px-5 pt-8 sm:px-8">
      {cert ? (
        <div className="animate-in relative overflow-hidden rounded-[36px] border-[1.5px] border-success bg-white p-7 sm:p-10">
          <span
            aria-hidden
            className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-mint/40"
          />
          <p className="relative inline-flex items-center gap-2 rounded-pill bg-success px-4 py-2 font-extrabold text-white">
            <CheckIcon width={18} height={18} strokeWidth={3} /> Valid
            certificate
          </p>
          <p className="relative mt-8 text-sm font-semibold text-muted">
            This certifies that
          </p>
          <h1 className="relative mt-1 font-hand text-5xl leading-none">
            {cert.name}
          </h1>
          <p className="relative mt-4 text-lg">
            completed <strong>{cert.course}</strong> at {BRAND}.
          </p>
          <dl className="relative mt-8 grid grid-cols-2 gap-4 border-t border-dashed border-line pt-6 text-sm">
            <div>
              <dt className="text-muted">Certificate ID</dt>
              <dd className="font-mono font-bold">{id}</dd>
            </div>
            <div>
              <dt className="text-muted">Issued on</dt>
              <dd className="font-bold">{fmt(cert.issued)}</dd>
            </div>
          </dl>
        </div>
      ) : (
        <div className="animate-in rounded-[36px] border-[1.5px] border-dashed border-danger/40 bg-white/80 p-7 text-center sm:p-10">
          <p className="font-hand text-3xl text-danger">hmm…</p>
          <h1 className="mt-2 text-3xl font-extrabold">
            Certificate not found
          </h1>
          <p className="mt-2 text-muted">
            We have no certificate with the ID{" "}
            <span className="font-mono font-bold text-ink">{id}</span>. Check
            for typos, or ask the holder for the link we emailed them.
          </p>
        </div>
      )}
      <div className="wob relative mt-8 rounded-[28px] p-6">
        <Glass most={28} />
        <p className="mb-4 font-extrabold">Check another certificate</p>
        <VerifyForm />
      </div>
      <div className="mt-6 text-center">
        <ButtonLink href="/" variant="ghost">
          About {BRAND}
        </ButtonLink>
      </div>
    </div>
  );
}
