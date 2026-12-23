"use client";

import { ErrorScreen } from "@/components/system";

export default function CheckoutError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen inline error={error} retry={retry} support="/contact" home="/courses" />;
}
