import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AssignmentDetail } from "@/components/student/assignments";
import { PageHead } from "@/components/student/kit";
import { assignments, getAssignment } from "@/lib/student";
import { Suspense } from "react";
import Loading from "@/app/(student)/dashboard/loading";

export const generateStaticParams = () =>
  assignments.map((a) => ({ id: a.id }));

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/assignments/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: getAssignment(id)?.title ?? "Assignment" };
}

export default function AssignmentPage({
  params,
}: PageProps<"/dashboard/assignments/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <AssignmentPageBody params={params} />
    </Suspense>
  );
}

/* Reads the URL params inside Suspense so the route shell stays shared and navigation is instant. */
async function AssignmentPageBody({
  params,
}: Pick<PageProps<"/dashboard/assignments/[id]">, "params">) {
  const { id } = await params;
  const a = getAssignment(id);
  if (!a) notFound();
  return (
    <>
      <PageHead
        title=""
        back={{ href: "/dashboard/assignments", label: "Assignments" }}
      />
      <AssignmentDetail a={a} />
    </>
  );
}
