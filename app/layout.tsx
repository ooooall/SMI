import type { Metadata, Viewport } from "next";
import "./globals.css";
import { DEFAULT_PWA_ICON_ID, getPwaIconOption } from "@/lib/pwa-icons";
import { PwaRegister } from "@/components/pwa-register";
import { PwaIconManager } from "@/components/pwa-icon-manager";
import { ViewportHeightFix } from "@/components/viewport-height-fix";

const defaultIcon = getPwaIconOption(DEFAULT_PWA_ICON_ID);

export const metadata: Metadata = {
  title: {
    default: "SMI Messenger",
    template: "%s | SMI Messenger"
  },
  description: "Realtime SaaS messenger powered by Next.js and Supabase.",
  manifest: `/api/manifest?icon=${DEFAULT_PWA_ICON_ID}`,
  applicationName: "SMI Messenger",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "SMI"
  },
  icons: {
    icon: [
      { url: defaultIcon.icon192, sizes: "192x192", type: "image/png" }
    ],
    apple: [
      { url: defaultIcon.apple180, sizes: "180x180", type: "image/png" }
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
        <PwaIconManager />
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
