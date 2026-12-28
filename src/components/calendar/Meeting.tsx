"use client";
import { Icon } from "@/components/ui/Icon";
import type { Meeting } from "@/lib/eventProps";

// Brand marks come from theSVG (thesvg.org), saved in public/brands. They are plain <img>s so their internal gradient ids cannot clash.
export const MEETING_OPTIONS: { id: Meeting; label: string; src?: string }[] = [
  { id: "meet", label: "Google Meet", src: "/brands/meet.svg" },
  { id: "teams", label: "Microsoft Teams", src: "/brands/teams.svg" },
  { id: "zoom", label: "Zoom", src: "/brands/zoom.svg" },
  { id: "person", label: "Personal (FTF)" },
];

export const meetingLabel = (m: Meeting) => MEETING_OPTIONS.find((o) => o.id === m)?.label ?? "";

export function MeetingIcon({ kind, size = 20 }: { kind: Meeting; size?: number }) {
  const src = MEETING_OPTIONS.find((o) => o.id === kind)?.src;
  // eslint-disable-next-line @next/next/no-img-element -- small static brand marks, nothing to optimise
  return src ? <img src={src} alt="" width={size} height={size} className="shrink-0 object-contain" style={{ width: size, height: size }} /> : <Icon name="users" size={size} className="shrink-0 text-text-2" />;
}
