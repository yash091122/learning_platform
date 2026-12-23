import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Checkout } from "@/components/checkout/checkout";
import { allBatchIds, checkoutItem } from "@/lib/checkout";
import { Suspense } from "react";
import Loading from "@/app/(checkout)/loading";

export const generateStaticParams = () =>
  allBatchIds().map((batchId) => ({ batchId }));

export async function generateMetadata({
  params,
}: PageProps<"/checkout/[batchId]">): Promise<Metadata> {
  const { batchId } = await params;
  const item = checkoutItem(batchId);
  return { title: item ? `Checkout · ${item.course.title}` : "Checkout" };
}

export default function CheckoutPage({
  params,
}: PageProps<"/checkout/[batchId]">) {
  return (
    <Suspense fallback={<Loading />}>
      <CheckoutPageBody params={params} />
    </Suspense>
  );
}

/* Reads the URL params inside Suspense so the route shell stays shared and navigation is instant. */
async function CheckoutPageBody({
  params,
}: Pick<PageProps<"/checkout/[batchId]">, "params">) {
  const { batchId } = await params;
  const item = checkoutItem(batchId);
  if (!item || item.course.status !== "active") notFound();
  return (
    <Checkout course={item.course} batch={item.batch} tutor={item.tutor} />
  );
}
