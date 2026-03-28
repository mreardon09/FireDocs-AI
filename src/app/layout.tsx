import type { Metadata } from "next";
import { Geist, Geist_Mono, Outfit } from "next/font/google";
import { Toaster } from "sonner";
import { ConditionalPlanProvider } from "@/components/providers/ConditionalPlanProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FireDocs - Fire Department Document Generation",
  description:
    "AI-powered document generation for fire departments. Create IAPs, Pre-Incident Plans, After Action Reports, and Memos with ease.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full bg-gray-50">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${outfit.variable} antialiased h-full`}
      >
        <ConditionalPlanProvider>
          {children}
          <Toaster richColors position="top-right" />
        </ConditionalPlanProvider>
      </body>
    </html>
  );
}
