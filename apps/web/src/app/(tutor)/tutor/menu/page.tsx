import type { Metadata } from "next";
import { TutorMenu } from "@/components/tutor/menu";

export const metadata: Metadata = { title: "Menu" };

export default function Page() {
  return <TutorMenu />;
}
