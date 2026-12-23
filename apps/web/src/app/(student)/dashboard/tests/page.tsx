import type { Metadata } from "next";
import { PageHead } from "@/components/student/kit";
import { TestList } from "@/components/student/tests";

export const metadata: Metadata = { title: "Tests" };

export default function TestsPage() {
  return (
    <>
      <PageHead
        title="Tests"
        note="Start is active only inside the test window"
      />
      <TestList />
    </>
  );
}
