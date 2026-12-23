import type { Metadata } from "next";
import { AdminBatches } from "@/components/admin/catalog";

export const metadata: Metadata = { title: "Batches" };

export default function Page() {
  return <AdminBatches />;
}
