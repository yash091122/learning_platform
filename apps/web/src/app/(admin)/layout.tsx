import type { Metadata } from "next";
import { AppShell } from "@/components/shell";

export const metadata: Metadata = { title: { template: "%s · Admin", default: "Admin" }, robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/">) {
  return <AppShell role="admin">{children}</AppShell>;
}
