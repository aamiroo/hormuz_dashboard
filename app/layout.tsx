import type { Metadata } from "next";
import { Vazirmatn, IBM_Plex_Mono } from "next/font/google";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { DashboardLiveProvider } from "@/components/providers/DashboardLiveProvider";
import "./globals.css";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-vazirmatn",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "داشبورد پایش تنگه هرمز",
  description: "پایش لحظه‌ای بازار انرژی و تحولات ژئوپلیتیک تنگه هرمز",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${vazirmatn.variable} ${plexMono.variable}`}
    >
      <body className="bg-bg font-sans text-ink antialiased">
        <QueryProvider><DashboardLiveProvider>{children}</DashboardLiveProvider></QueryProvider>
      </body>
    </html>
  );
}