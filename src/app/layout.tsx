import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Providers } from "@/components/providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const interTight = Inter_Tight({ subsets: ["latin"], weight: ["900"], variable: "--font-inter-tight" });

import { SITE } from "@/lib/site";

const description = "Remember what you did and why it mattered, even without numbers. A private work log that is yours, not your employer's.";

export const metadata: Metadata = {
  ...(SITE.url ? { metadataBase: new URL(SITE.url) } : {}),
  title: "Because: proof of your work",
  description,
  applicationName: "Because",
  openGraph: { title: "Because: proof of your work", description, siteName: "Because", type: "website" },
  twitter: { card: "summary_large_image", title: "Because: proof of your work", description },
  appleWebApp: { capable: true, title: "Because", statusBarStyle: "default" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, interactiveWidget: "resizes-content", themeColor: "#FFFFFF" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${interTight.variable}`}>
      <body className="min-h-dvh antialiased">
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
