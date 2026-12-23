import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/shell";

export const metadata: Metadata = { robots: { index: false } };

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return <AuthShell>{children}</AuthShell>;
}
