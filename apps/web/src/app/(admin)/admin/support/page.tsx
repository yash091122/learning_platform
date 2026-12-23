import type { Metadata } from "next";
import { AdminSupport } from "@/components/admin/comms";

export const metadata: Metadata = { title: "Support" };

export default function Page() {
  return <AdminSupport />;
}
