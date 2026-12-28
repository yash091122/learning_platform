import type { Metadata } from "next";
import { DayLanding } from "@/components/jelly-landing/client";
import { Splash } from "@/components/jelly-landing/components/Splash";
import { JsonLd } from "@/components/site/json-ld";
import { activeCourses } from "@/lib/catalog";
import { BRAND, CONTACT } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${BRAND} · Live placement prep with tutors who hire` },
  description:
    "Live placement-prep classes on fixed weekly days. DSA, aptitude, core CS, system design and mock interviews in small batches.",
  openGraph: {
    title: `${BRAND} · Live placement prep`,
    description:
      "Small live batches, honest feedback, recordings for every class.",
    type: "website",
  },
};

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "EducationalOrganization",
          name: BRAND,
          email: CONTACT.email,
          address: CONTACT.address,
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: activeCourses.slice(0, 10).map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "Course",
              name: c.title,
              description: c.short,
              url: `/courses/${c.slug}`,
              provider: { "@type": "Organization", name: BRAND },
            },
          })),
        }}
      />
      <Splash />
      <DayLanding />
    </>
  );
}
