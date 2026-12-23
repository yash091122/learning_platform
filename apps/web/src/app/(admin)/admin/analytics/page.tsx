import type { Metadata } from "next";
import { AdminAnalytics } from "@/components/admin/insights";

export const metadata: Metadata = { title: "Analytics" };

export default function Page() {
  return <AdminAnalytics />;
}
