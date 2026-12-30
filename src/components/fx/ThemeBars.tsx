"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { barColor } from "@/lib/themeColor";

/** Writes the colour into every theme-color tag: an installed Android app may ignore their media queries. */
export function syncBars() {
  const color = barColor(document.documentElement.dataset.theme, matchMedia("(prefers-color-scheme: dark)").matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", color));
}

export function ThemeBars() {
  const path = usePathname(); // a navigation can re-render the tags from the server
  useEffect(() => {
    syncBars();
    const q = matchMedia("(prefers-color-scheme: dark)");
    q.addEventListener("change", syncBars);
    return () => q.removeEventListener("change", syncBars);
  }, [path]);
  return null;
}
