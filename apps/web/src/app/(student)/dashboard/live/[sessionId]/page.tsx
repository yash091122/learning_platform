import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Classroom } from "@/components/student/classroom";
import { PageHead } from "@/components/student/kit";
import { getSession, sessions } from "@/lib/student";
import Loading from "@/app/(student)/dashboard/loading";

export const generateStaticParams = () =>
  sessions.map((s) => ({ sessionId: s.id }));

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/live/[sessionId]">): Promise<Metadata> {
  const { sessionId } = await params;
  return { title: getSession(sessionId)?.title ?? "Live class" };
}

export default function LivePage({
  params,
}: PageProps<"/dashboard/live/[sessionId]">) {
  return (
    <Suspense fallback={<Loading />}>
      <LivePageBody params={params} />
    </Suspense>
  );
}

/* Reads the URL params inside Suspense so the route shell stays shared and navigation is instant. */
async function LivePageBody({
  params,
}: Pick<PageProps<"/dashboard/live/[sessionId]">, "params">) {
  const { sessionId } = await params;
  const s = getSession(sessionId);
  if (!s) notFound();
  return (
    <>
      <PageHead
        title=""
        back={{ href: "/dashboard/schedule", label: "Schedule" }}
      />
      <Suspense
        fallback={<div className="skeleton aspect-video rounded-card" />}
      >
        <Classroom key={s.id} s={s} />
      </Suspense>
    </>
  );
}
