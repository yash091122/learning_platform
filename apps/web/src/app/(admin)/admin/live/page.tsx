import type { Metadata } from "next";
import { LiveMonitor } from "@/components/admin/dashboard";

export const metadata: Metadata = { title: "Live monitor" };

export default function Page() {
  return <LiveMonitor />;
}
