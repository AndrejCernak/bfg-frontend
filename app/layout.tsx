import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// SK Modernist: jediné písmo značky Babylo, len Regular a Bold.
const modernist = localFont({
  variable: "--font-modernist",
  display: "swap",
  src: [
    { path: "./fonts/Sk-Modernist-Regular.otf", weight: "400", style: "normal" },
    { path: "./fonts/Sk-Modernist-Bold.otf", weight: "700", style: "normal" },
  ],
});

export const metadata: Metadata = {
  title: { default: "Babylo", template: "%s · Babylo" },
  description: "Klienti, úlohy, hovory, e-maily a odpracovaný čas na jednom mieste.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0b1a1d",
  viewportFit: "cover", // spodné menu siaha až po okraj displeja
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sk" className={`${modernist.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
