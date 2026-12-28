import type { Metadata } from "next";
import { AssignmentList } from "@/components/student/assignments";
import { PageTitle } from "@/components/student/kit";

export const metadata: Metadata = { title: "Assignments" };

export default function AssignmentsPage() {
  return (
    <>
      <PageTitle text="Assignments" />
      <div className="mt-5 lg:mt-7">
        <AssignmentList />
      </div>
    </>
  );
}
