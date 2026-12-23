"use client";

import { ErrorScreen } from "@/components/system";

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen inline error={error} retry={retry} support="/dashboard/support" home="/dashboard" />;
}
