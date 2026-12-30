import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "tasky",
    short_name: "tasky",
    description: "Tasks, calendars on every Google account, and a work sheet with hours and pay.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F4F3F0",
    // No theme_color, on purpose: see manifest.test.ts.
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
