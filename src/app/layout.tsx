import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { PWARegister } from "@/components/providers/pwa-register";
import { WakeLock } from "@/components/providers/wake-lock";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const archivo = localFont({
  src: "../fonts/archivo.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Klarte Recette",
  description: "Nos recettes, la semaine et les courses.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Recettes",
  },
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#F2F3F5",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={archivo.variable}>
      <body>
        {children}
        <Toaster />
        <PWARegister />
        <WakeLock />
      </body>
    </html>
  );
}
