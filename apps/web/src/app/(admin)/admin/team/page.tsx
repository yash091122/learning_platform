import type { Metadata } from "next";
import { TeamRoles } from "@/components/admin/people";

export const metadata: Metadata = { title: "Team and roles" };

export default function Page() {
  return <TeamRoles />;
}
