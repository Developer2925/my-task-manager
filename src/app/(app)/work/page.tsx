import type { Metadata } from "next";
import { WorkView } from "@/components/work/WorkView";

export const metadata: Metadata = { title: "Work" };
export default function Page() {
  return <WorkView />;
}
