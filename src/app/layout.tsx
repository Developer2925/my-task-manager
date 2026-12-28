import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Cedarville_Cursive, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { NoZoom } from "@/components/fx/NoZoom";

const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
/** Wordmark only. One weight, so no `font-weight` games. */
const brand = Cedarville_Cursive({ variable: "--font-brand", weight: "400", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "tasky", template: "%s · tasky" },
  description: "Tasks, calendars on every Google account, and a work sheet with hours and pay.",
  appleWebApp: { capable: true, title: "tasky", statusBarStyle: "default" },
};
// Browser and status bar colour = the page background, so the bars never show a brand colour. A forced theme wins over the system one.
const BAR = { light: "#F4F3F0", dark: "#161512" };
export async function generateViewport(): Promise<Viewport> {
  const t = (await cookies()).get("theme")?.value;
  const themeColor = t === "light" ? BAR.light : t === "dark" ? BAR.dark : [{ media: "(prefers-color-scheme: light)", color: BAR.light }, { media: "(prefers-color-scheme: dark)", color: BAR.dark }];
  return { width: "device-width", initialScale: 1, viewportFit: "cover", maximumScale: 1, userScalable: false, themeColor };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const t = (await cookies()).get("theme")?.value;
  const theme = t === "light" || t === "dark" ? t : "system";
  return (
    <html lang="en" data-theme={theme} className={`${sans.variable} ${mono.variable} ${brand.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning><NoZoom />{children}</body>
    </html>
  );
}
