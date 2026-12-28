import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "My Task Manager",
    short_name: "Tasks",
    description: "Tasks, calendars on every Google account, and a work sheet with hours and pay.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fbfaf9",
    theme_color: "#C33B22",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
