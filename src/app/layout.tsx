import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HashScrollManager from "@/components/HashScrollManager";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { WishlistProvider } from "@/components/wishlist/wishlist-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const THEME_INIT_SCRIPT = `(function(){try{var key="mediflow-theme";var stored=window.localStorage.getItem(key);var theme=stored==="dark"||stored==="light"?stored:window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var root=document.documentElement;root.classList.toggle("dark",theme==="dark");root.style.colorScheme=theme;}catch(e){}})();`;

export const metadata: Metadata = {
  title: "MediFlow — Your Health, Our Priority",
  description:
    "Find trusted specialists, book appointments, and manage your healthcare journey with MediFlow.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          // Applies the stored theme before first paint to prevent a flash.
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <WishlistProvider>
            <HashScrollManager />
            <Suspense
              fallback={
                <header
                  aria-hidden="true"
                  className="sticky top-0 z-50 h-16 w-full border-b border-slate-200/80 bg-white/95"
                />
              }
            >
              <Navbar />
            </Suspense>
            <main className="flex-1">{children}</main>
            <Suspense fallback={null}>
              <Footer />
            </Suspense>
            <ThemeToggle className="fixed bottom-5 right-5 z-40 print:hidden" />
          </WishlistProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
