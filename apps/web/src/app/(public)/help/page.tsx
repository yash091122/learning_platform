import type { Metadata } from "next";
import { HelpCenter } from "@/components/site/help";
import { JsonLd } from "@/components/site/json-ld";
import { HELP_FAQ } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Help & FAQ",
  description:
    "Answers about payments, live classes, recordings, certificates and refunds.",
};

export default function HelpPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: HELP_FAQ.flatMap((g) => g.items).map((i) => ({
            "@type": "Question",
            name: i.q,
            acceptedAnswer: { "@type": "Answer", text: i.a },
          })),
        }}
      />
      <HelpCenter />
    </>
  );
}
