import type { Metadata } from "next";
import { AssignmentList } from "@/components/student/assignments";
import { PageHead } from "@/components/student/kit";

export const metadata: Metadata = { title: "Assignments" };

export default function AssignmentsPage() {
  return (
    <>
      <PageHead title="Assignments" note="Sorted by due date" />
      <AssignmentList />
    </>
  );
}
