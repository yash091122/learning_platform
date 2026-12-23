import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/student/kit";
import { TestResult } from "@/components/student/tests";
import { getTest, tests } from "@/lib/student";
import { Suspense } from "react";
import Loading from "@/app/(student)/dashboard/loading";

export const generateStaticParams = () => tests.map((t) => ({ id: t.id }));

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/tests/[id]/result">): Promise<Metadata> {
  const { id } = await params;
  return { title: `${getTest(id)?.title ?? "Test"} · result` };
}

export default function Page({
  params,
}: PageProps<"/dashboard/tests/[id]/result">) {
  return (
    <Suspense fallback={<Loading />}>
      <PageBody params={params} />
    </Suspense>
  );
}

/* Reads the URL params inside Suspense so the route shell stays shared and navigation is instant. */
async function PageBody({
  params,
}: Pick<PageProps<"/dashboard/tests/[id]/result">, "params">) {
  const { id } = await params;
  const t = getTest(id);
  if (!t) notFound();
  return (
    <>
      <PageHead title="" back={{ href: "/dashboard/tests", label: "Tests" }} />
      <TestResult t={t} />
    </>
  );
}
