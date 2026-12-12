import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { siteUrl } from "@/lib/site/url";
import "./globals.css";

const funnel = localFont({ src: "./fonts/funnel-sans.woff2", weight: "400 700", variable: "--font-funnel", display: "swap" });
const jetbrains = localFont({ src: "./fonts/jetbrains-mono.woff2", weight: "400 600", variable: "--font-jetbrains", display: "swap", preload: false });

export const metadata: Metadata = {
  title: { default: "Alloca — Agent-ready reservations on Sui", template: "%s · Alloca" },
  description: "Let agents reserve scarce inventory under your rules. Keep payment in the customer's wallet.",
  icons: { icon: "/alloca.svg" },
  metadataBase: new URL(siteUrl()),
  openGraph: {
    title: "Alloca — Let agents reserve. Keep payment yours.",
    description: "Merchant-controlled reservations for human and agent commerce, built on Sui.",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#111010", colorScheme: "dark", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${funnel.variable} ${jetbrains.variable}`}><body><a className="skip" href="#main">Skip to content</a>{children}</body></html>;
}
