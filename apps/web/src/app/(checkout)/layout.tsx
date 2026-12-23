import type { Metadata } from "next";
import { CheckoutShell } from "@/components/checkout/shared";

export const metadata: Metadata = { robots: { index: false } };

export default function CheckoutLayout({ children }: LayoutProps<"/">) {
  return <CheckoutShell>{children}</CheckoutShell>;
}
