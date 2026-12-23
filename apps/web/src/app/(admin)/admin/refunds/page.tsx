import type { Metadata } from "next";
import { AdminRefunds } from "@/components/admin/money";

export const metadata: Metadata = { title: "Refunds" };

export default function Page() {
  return <AdminRefunds />;
}
