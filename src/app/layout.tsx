import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import PWAInstallBanner from "@/components/PWAInstallBanner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// The live site keeps a saved copy, so it opens fast and works with weak internet
const installApp = `
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js');
    });
    // Reload only for an update, never on a first visit while someone is typing
    let refreshing = !navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });
  }
`;

// While developing, saved copies would show old code, so they are removed
const removeSavedCopies = `
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(async function (saved) {
      if (saved.length === 0) return;
      await Promise.all(saved.map(function (s) { return s.unregister(); }));
      const names = await caches.keys();
      await Promise.all(names.map(function (n) { return caches.delete(n); }));
      window.location.reload();
    });
  }
`;

export const viewport: Viewport = {
  themeColor: "#0F172A",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: "RouteRescue LK | Emergency Breakdown Assistance",
  description: "Sri Lanka's Emergency Breakdown Assistance & Live Road-Safety Alerts for Approaching Drivers.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "RouteRescue LK",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/logo.png", type: "image/png" },
    ],
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full scroll-smooth dark" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
          crossOrigin=""
        />
        <script dangerouslySetInnerHTML={{ __html: process.env.NODE_ENV === 'production' ? installApp : removeSavedCopies }} />
      </head>
      <body className={`${geistSans.className} bg-slate-950 text-slate-100 min-h-full flex flex-col antialiased`}>
        <PWAInstallBanner />
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
