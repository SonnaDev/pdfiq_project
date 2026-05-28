import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PDFIQ - Free AI Document Intelligence & Structured Insights",
  description: "Instantly transform invoices, contracts, research papers, and resumes into structured insights, risks, CSV, JSON, and summaries. 100% Free - No signup required.",
  keywords: ["PDF OCR", "AI PDF parser", "Structured data extraction", "Contract analysis", "Resume scoring", "Invoice processing", "Free PDF AI"],
  authors: [{ name: "PDFIQ Team" }],
  openGraph: {
    title: "PDFIQ - Free AI Document Intelligence",
    description: "Transform PDFs into actionable insights, tables, CSV, and JSON. 100% Free - No signup.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#09090b",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <head>
        {/* Google AdSense Script - Replace ca-pub-XXXXXXXXXXXXXXXX with your AdSense Publisher ID */}
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
          crossOrigin="anonymous"
          strategy="lazyOnload"
        />
      </head>
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-50 selection:bg-zinc-800 selection:text-zinc-100">
        {children}
      </body>
    </html>
  );
}
