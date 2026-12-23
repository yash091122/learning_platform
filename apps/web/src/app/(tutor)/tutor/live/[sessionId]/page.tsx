import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ControlRoom } from "@/components/tutor/control-room";
import { getTSession, tutorSessions } from "@/lib/tutor";

export const metadata: Metadata = { title: "Live control room" };
export const generateStaticParams = () =>
  tutorSessions
    .filter((s) => s.status === "scheduled")
    .map((s) => ({ sessionId: s.id }));

export default function Page({ params }: PageProps<"/tutor/live/[sessionId]">) {
  return (
    <Suspense fallback={<div className="skeleton aspect-video rounded-card" />}>
      <LiveContent params={params} />
    </Suspense>
  );
}

async function LiveContent({
  params,
}: {
  params: PageProps<"/tutor/live/[sessionId]">["params"];
}) {
  const { sessionId } = await params;
  const s = getTSession(sessionId);
  if (!s) notFound();
  return <ControlRoom key={s.id} s={s} />;
}
