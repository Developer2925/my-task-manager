import type { Metadata } from "next";
import { SettingsView } from "@/components/settings/SettingsView";

export const metadata: Metadata = { title: "Work sheet settings" };
export default function Page() {
  return <SettingsView tab="work" />;
}
