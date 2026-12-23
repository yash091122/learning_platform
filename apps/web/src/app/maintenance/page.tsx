import type { Metadata } from "next";
import { MaintenanceView } from "./view";

export const metadata: Metadata = {
  title: "Back soon",
  robots: { index: false },
};

/* SH-04: where the edge proxy sends visitors while maintenance mode is on. */
export default function Maintenance() {
  return <MaintenanceView />;
}
