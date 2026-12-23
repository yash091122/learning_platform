import type { Metadata } from "next";
import { UserDetail } from "@/components/admin/people";
import { users } from "@/lib/admin";
import { Suspense } from "react";
import Loading from "@/app/(admin)/admin/loading";

export const metadata: Metadata = { title: "User" };
export const generateStaticParams = () => users.map((u) => ({ id: u.id }));

export default function Page({ params }: PageProps<"/admin/users/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <PageBody params={params} />
    </Suspense>
  );
}

/* Reads the URL params inside Suspense so the route shell stays shared and navigation is instant. */
async function PageBody({
  params,
}: Pick<PageProps<"/admin/users/[id]">, "params">) {
  const { id } = await params;
  return <UserDetail key={id} id={id} />;
}
