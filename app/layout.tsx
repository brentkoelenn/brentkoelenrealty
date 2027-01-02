import type { Metadata } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PastureScene from "@/components/scene/PastureScene";
import { siteConfig } from "@/lib/config/site";

// Fonts are self-hosted from npm (Archivo), so builds do not
// depend on Google Fonts being reachable.

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: {
    default: `${siteConfig.agentName} | ${siteConfig.agentTitle} in Grey Bruce & Bruce County`,
    template: `%s | ${siteConfig.agentName}, ${siteConfig.agentTitle}`,
  },
  description:
    "Brent Koelen is a REALTOR® with eXp Realty serving Grey Bruce and Bruce County, Ontario — including Hanover, Walkerton, Owen Sound, Kincardine, Port Elgin, Southampton and Sauble Beach. Search homes, farms and farmland.",
  keywords: [
    "real estate Grey Bruce",
    "Grey Bruce realtor",
    "homes for sale Grey Bruce",
    "homes for sale Hanover Ontario",
    "real estate Hanover Ontario",
    "homes for sale Walkerton Ontario",
    "farms for sale Bruce County",
    "farmland for sale Grey County",
  ],
  openGraph: {
    title: `${siteConfig.agentName} | ${siteConfig.agentTitle} in Grey Bruce & Bruce County`,
    description:
      "Search homes, farms and farmland across Grey Bruce and Bruce County, Ontario with REALTOR® Brent Koelen, eXp Realty.",
    siteName: siteConfig.siteName,
    locale: "en_CA",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" data-scroll-behavior="smooth">
      <body className="relative flex min-h-full flex-col">
        <PastureScene />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
