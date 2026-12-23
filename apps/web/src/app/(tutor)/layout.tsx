import { AppShell } from "@/components/shell";

export default function TutorLayout({ children }: LayoutProps<"/">) {
  return <AppShell role="tutor">{children}</AppShell>;
}
