import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/student/kit";
import { RecordingPlayer } from "@/components/student/player";
import { getRecording, recordings } from "@/lib/student";
import { Suspense } from "react";
import Loading from "@/app/(student)/dashboard/loading";

export const generateStaticParams = () => recordings.map((r) => ({ id: r.id }));

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/recordings/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: getRecording(id)?.title ?? "Recording" };
}

export default function RecordingPage({
  params,
}: PageProps<"/dashboard/recordings/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <RecordingPageBody params={params} />
    </Suspense>
  );
}

/* Reads the URL params inside Suspense so the route shell stays shared and navigation is instant. */
async function RecordingPageBody({
  params,
}: Pick<PageProps<"/dashboard/recordings/[id]">, "params">) {
  const { id } = await params;
  const rec = getRecording(id);
  if (!rec) notFound();
  return (
    <>
      <PageHead
        title=""
        back={{ href: "/dashboard/recordings", label: "Recordings" }}
      />
      <RecordingPlayer key={rec.id} rec={rec} />
    </>
  );
}
