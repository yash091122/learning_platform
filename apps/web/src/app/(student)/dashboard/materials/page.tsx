import type { Metadata } from "next";
import { PageHead } from "@/components/student/kit";
import { MaterialList } from "@/components/student/materials";

export const metadata: Metadata = { title: "Materials" };

export default function MaterialsPage() {
  return (
    <>
      <PageHead
        title="Materials"
        note="Notes, slides and links from every class"
      />
      <MaterialList />
    </>
  );
}
