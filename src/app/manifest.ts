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
    theme_color: "#F4F3F0",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
