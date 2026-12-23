import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GoLiveSetup } from "@/components/tutor/go-live";
import { getTSession, tutorSessions } from "@/lib/tutor";

export const metadata: Metadata = { title: "Go live setup" };
export const generateStaticParams = () =>
  tutorSessions
    .filter((s) => s.status === "scheduled")
    .map((s) => ({ id: s.id }));

export default function Page({ params }: PageProps<"/tutor/sessions/[id]">) {
  return (
    <Suspense fallback={<div className="skeleton h-96 rounded-card" />}>
      <SessionContent params={params} />
    </Suspense>
  );
}

async function SessionContent({
  params,
}: {
  params: PageProps<"/tutor/sessions/[id]">["params"];
}) {
  const { id } = await params;
  const s = getTSession(id);
  if (!s) notFound();
  return <GoLiveSetup key={s.id} s={s} />;
}
