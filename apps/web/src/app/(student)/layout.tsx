import { AppShell } from "@/components/shell";

export default function StudentLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
