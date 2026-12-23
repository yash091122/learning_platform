"use client";

import { ErrorScreen } from "@/components/system";

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen inline error={error} retry={retry} support="/contact" home="/admin" />;
}
