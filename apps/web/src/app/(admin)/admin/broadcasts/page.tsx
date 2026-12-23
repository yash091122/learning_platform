import type { Metadata } from "next";
import { AdminBroadcasts } from "@/components/admin/comms";

export const metadata: Metadata = { title: "Broadcasts" };

export default function Page() {
  return <AdminBroadcasts />;
}
