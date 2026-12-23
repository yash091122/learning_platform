import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal";

export const metadata: Metadata = { title: "Refund policy" };

export default function RefundPage() {
  return (
    <LegalPage
      title="Refund policy"
      version="1.0"
      updated="2026-12-12"
      intro="If a course is not right for you, we want you to get your money back without a fight. Here is how it works."
      sections={[
        {
          id: "window",
          title: "When you can ask",
          body: (
            <p>
              Within 7 days of your batch start date, as long as you have
              attended fewer than 3 live classes.
            </p>
          ),
        },
        {
          id: "how",
          title: "How to ask",
          body: (
            <p>
              Go to Payments in your account, choose the order and press Request
              refund. Tell us why if you like; it helps us improve, but it is
              optional.
            </p>
          ),
        },
        {
          id: "time",
          title: "How long it takes",
          body: (
            <p>
              We reply within 2 working days. Approved refunds reach your
              original payment method in 5 to 7 working days.
            </p>
          ),
        },
        {
          id: "partial",
          title: "Batch cancelled by us",
          body: (
            <p>
              If we cancel a batch, you get a full refund or a free move to
              another batch, your choice.
            </p>
          ),
        },
        {
          id: "not",
          title: "When refunds do not apply",
          body: (
            <ul>
              <li>After the 7-day window.</li>
              <li>
                If your account was suspended for breaking the terms of service.
              </li>
            </ul>
          ),
        },
      ]}
    />
  );
}
