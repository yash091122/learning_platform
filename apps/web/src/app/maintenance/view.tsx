"use client";

import { MaintenanceScreen, useMaintenance } from "@/components/system";

export function MaintenanceView() {
  const m = useMaintenance();
  return (
    <MaintenanceScreen until={m.maintenanceUntil} note={m.maintenanceNote} />
  );
}
