import type { Metadata } from "next";
import { NotFoundScreen } from "@/components/system";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default function NotFound() {
  return <NotFoundScreen />;
}
