import type { Metadata } from "next";
import { TasksView } from "@/components/tasks/TasksView";

export const metadata: Metadata = { title: "Tasks" };
export default async function Page({ searchParams }: { searchParams: Promise<{ archive?: string }> }) {
  const { archive } = await searchParams;
  return <TasksView key={archive ?? ""} startArchived={archive === "1"} />;
}
