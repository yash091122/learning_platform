import type { Metadata } from "next";
import { BlogIndex } from "@/components/site/blog";
import { PageHeader } from "@/components/site/shell";

export const metadata: Metadata = {
  title: "Blog & free resources",
  description:
    "Placement tips, company guides and free sheets from our tutors.",
};

export default function BlogPage() {
  return (
    <>
      <PageHeader
        art="pencil"
        note="free stuff, written by tutors"
        title="Notes from the prep room"
        body="Plans, guides and printable sheets. No fluff, no listicles about ‘10 habits of successful engineers’."
      />
      <BlogIndex />
    </>
  );
}
