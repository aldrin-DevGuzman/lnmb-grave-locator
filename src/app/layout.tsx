import type { Metadata, Viewport } from "next";
import { Marcellus, Public_Sans } from "next/font/google";
import { Nav } from "@/components/nav";
import { Providers } from "@/components/providers";
import "./globals.css";

const display = Marcellus({ weight: "400", subsets: ["latin"], variable: "--font-marcellus" });
const sans = Public_Sans({ subsets: ["latin"], variable: "--font-public-sans" });

export const metadata: Metadata = {
  title: { default: "LNMB Grave Locator", template: "%s | LNMB Grave Locator" },
  description: "Find a grave at the Libingan ng mga Bayani and get directions to it, even without a signal.",
  appleWebApp: { capable: true, title: "LNMB Locator" },
};
export const viewport: Viewport = { themeColor: "#1d4a31", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body><Providers><div className="flex h-dvh flex-col"><Nav />{children}</div></Providers></body>
    </html>
  );
}
