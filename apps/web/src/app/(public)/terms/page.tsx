import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal";
import { BRAND, CONTACT } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of service" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      version="1.0"
      updated="2026-12-12"
      intro={`These terms cover your use of ${BRAND}: browsing courses, buying them, and attending live classes. By creating an account you agree to them.`}
      sections={[
        {
          id: "account",
          title: "Your account",
          body: (
            <p>
              Keep your login details private. One account is for one person;
              sharing access to paid classes is not allowed and may lead to
              suspension.
            </p>
          ),
        },
        {
          id: "courses",
          title: "Courses and batches",
          body: (
            <p>
              Each course runs in batches on fixed weekly days. If a tutor must
              move a class, we tell you at least 24 hours ahead when we can, and
              the recording is always available.
            </p>
          ),
        },
        {
          id: "payments",
          title: "Payments",
          body: (
            <p>
              Prices are in Indian rupees and include GST. Payment is confirmed
              only after our payment partner confirms it to us. Your enrollment
              starts once that happens.
            </p>
          ),
        },
        {
          id: "conduct",
          title: "Class conduct",
          body: (
            <ul>
              <li>Be kind in chat and Q&amp;A.</li>
              <li>Do not record, re-share or sell class content.</li>
              <li>Do not share other students’ details.</li>
            </ul>
          ),
        },
        {
          id: "content",
          title: "Content and certificates",
          body: (
            <p>
              Course content belongs to {BRAND} and its tutors. Certificates are
              issued when you meet the attendance and assignment rules shown on
              each course.
            </p>
          ),
        },
        {
          id: "liability",
          title: "Our responsibility",
          body: (
            <p>
              We work hard to help you prepare, but we cannot promise a job
              offer. Our liability is limited to the amount you paid for the
              course in question.
            </p>
          ),
        },
        {
          id: "changes",
          title: "Changes to these terms",
          body: (
            <p>
              When we change these terms we update the version and date above
              and email you about important changes.
            </p>
          ),
        },
        {
          id: "contact",
          title: "Contact",
          body: <p>Questions? Write to {CONTACT.email}.</p>,
        },
      ]}
    />
  );
}
