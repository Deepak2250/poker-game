import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  title: "Nocturne — Private Texas Hold'em Club",
  description:
    "Interactive frontend prototype for a private Texas Hold'em poker club.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full dark antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#0b0d10] text-[#f2f3f5] font-sans selection:bg-[#c9a45c]/30 selection:text-[#f2f3f5]">
        {children}
      </body>
    </html>
  );
}
