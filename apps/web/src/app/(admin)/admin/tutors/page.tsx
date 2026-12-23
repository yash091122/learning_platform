import type { Metadata } from "next";
import { AdminTutors } from "@/components/admin/tutors";

export const metadata: Metadata = { title: "Tutors" };

export default function Page() {
  return <AdminTutors />;
}
