import type { Metadata } from "next";
import { PageTitle } from "@/components/student/kit";
import { TestList } from "@/components/student/tests";

export const metadata: Metadata = { title: "Tests" };

export default function TestsPage() {
  return (
    <>
      <PageTitle text="Tests" />
      <div className="mt-5 lg:mt-7">
        <TestList />
      </div>
    </>
  );
}
