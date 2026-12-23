import type { Metadata } from "next";
import { Suspense } from "react";
import { TestResults } from "@/components/tutor/tests";
import { tutorTests } from "@/lib/tutor";

export const metadata: Metadata = { title: "Test results" };
export const generateStaticParams = () => tutorTests.map((t) => ({ id: t.id }));

export default function Page({ params }: PageProps<"/tutor/tests/[id]">) {
  return (
    <Suspense fallback={<div className="skeleton h-96 rounded-card" />}>
      <TestContent params={params} />
    </Suspense>
  );
}

async function TestContent({
  params,
}: {
  params: PageProps<"/tutor/tests/[id]">["params"];
}) {
  const { id } = await params;
  return <TestResults id={id} />;
}
