import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";
import { ViewportHeightFix } from "@/components/viewport-height-fix";

export const metadata: Metadata = {
  title: {
    default: "SMI Messenger",
    template: "%s | SMI Messenger"
  },
  description: "Realtime SaaS messenger powered by Next.js and Supabase.",
  manifest: "/manifest.json",
  applicationName: "SMI Messenger",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "SMI"
  },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" }
    ],
    apple: [
      { url: "/icons/apple-touch-icon.svg", type: "image/svg+xml" }
    ]
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0b0f19",
  colorScheme: "dark",
  interactiveWidget: "resizes-content"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="format-detection" content="telephone=no" />
      </head>
      <body>
        <ViewportHeightFix />
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
