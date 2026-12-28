import { Liquid } from "@/components/liquid-glass";
import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal";
import { BRAND, CONTACT } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      version="1.0"
      updated="2026-12-12"
      intro={`This explains what ${BRAND} collects about you, why, and what you can ask us to do with it. We follow India’s Digital Personal Data Protection Act, 2023.`}
      sections={[
        {
          id: "collect",
          title: "What we collect",
          body: (
            <ul>
              <li>Account details: name, email, phone, college.</li>
              <li>
                Learning data: classes attended, quiz scores, assignments.
              </li>
              <li>
                Payment references from our payment partner. We never see or
                store your card details.
              </li>
            </ul>
          ),
        },
        {
          id: "why",
          title: "Why we use it",
          body: (
            <p>
              To run your classes, send reminders, issue certificates, process
              refunds, and improve courses. We do not sell your data.
            </p>
          ),
        },
        {
          id: "share",
          title: "Who we share it with",
          body: (
            <p>
              Only the service providers that help run the platform, such as
              payments, email, WhatsApp messages and video hosting, under
              contracts that protect your data.
            </p>
          ),
        },
        {
          id: "cookies",
          title: "Cookies",
          body: (
            <p>
              Essential cookies keep you logged in. Optional analytics cookies
              are used only if you allow them in the cookie banner, and you can
              change your choice at any time.
            </p>
          ),
        },
        {
          id: "keep",
          title: "How long we keep it",
          body: (
            <p>
              While your account is active, and up to 3 years after for tax and
              certificate records. Recordings that include your chat messages
              are kept for 12 months.
            </p>
          ),
        },
        {
          id: "rights",
          title: "Your rights",
          body: (
            <>
              <p>
                You can ask to see, correct or delete your data at any time. We
                reply within 30 days.
              </p>
              <p>
                <a
                  href={`mailto:${CONTACT.email}?subject=${encodeURIComponent("Data deletion request")}`}
                  className="inline-flex min-h-11 items-center rounded-pill bg-ink px-5 font-bold text-white hover:bg-ink-2"
                ><Liquid />
                  Request data deletion
                </a>
              </p>
            </>
          ),
        },
        {
          id: "contact",
          title: "Grievance officer",
          body: (
            <p>
              Write to {CONTACT.email} with the subject “Privacy”. Address:{" "}
              {CONTACT.address}.
            </p>
          ),
        },
      ]}
    />
  );
}
