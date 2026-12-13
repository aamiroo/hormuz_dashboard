import type { Metadata } from "next";
import { Vazirmatn, IBM_Plex_Mono, Chakra_Petch } from "next/font/google";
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

const chakra = Chakra_Petch({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-en",
  display: "swap",
});

export const metadata: Metadata = {
  title: "داشبورد پایش تنگه هرمز",
  description: "پایش لحظه‌ای بازار انرژی و تحولات ژئوپلیتیک تنگه هرمز",
};

/** Applies the saved theme + locale before first paint (no flash of wrong theme/dir). */
const bootstrap = `
try {
  var t = localStorage.getItem("hormuz-theme");
  var dark = t === "dark" || (!t && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  var l = localStorage.getItem("hormuz-locale");
  if (l === "en" || l === "fa") {
    document.documentElement.dir = l === "en" ? "ltr" : "rtl";
    document.documentElement.lang = l;
  }
} catch (e) {
  document.documentElement.dataset.theme = "dark";
}
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${vazirmatn.variable} ${plexMono.variable} ${chakra.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootstrap }} />
      </head>
      <body className="bg-bg font-sans text-ink antialiased">
        <QueryProvider><DashboardLiveProvider>{children}</DashboardLiveProvider></QueryProvider>
      </body>
    </html>
  );
}
