import { MaintenanceGate } from "@/components/system";

/* The landing page brings its own nav and footer, so it sits outside the public shell. */
export default function LandingLayout({ children }: LayoutProps<"/">) {
  return <MaintenanceGate>{children}</MaintenanceGate>;
}
