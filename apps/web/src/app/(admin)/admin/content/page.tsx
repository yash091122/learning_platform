import type { Metadata } from "next";
import { AdminContent } from "@/components/admin/comms";

export const metadata: Metadata = { title: "Content" };

export default function Page() {
  return <AdminContent />;
}
