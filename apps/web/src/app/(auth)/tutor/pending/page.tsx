import type { Metadata } from "next";
import { PendingApproval } from "@/components/tutor/pending";

export const metadata: Metadata = { title: "Waiting for approval" };

export default function Page() {
  return <PendingApproval />;
}
