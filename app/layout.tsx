import type { Metadata } from "next";
import { Space_Grotesk, Instrument_Serif, Geist_Mono } from "next/font/google";
import "./globals.css";
import { LangProvider } from "@/components/providers/lang-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import SmoothScroll from "@/components/ui/smooth-scroll";
import Nav from "@/components/ui/nav";

const grotesk = Space_Grotesk({
  variable: "--font-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const serif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const mono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Eddy — Second Brain",
  description:
    "This isn't a portfolio — it's how I think. A living second brain and a live demo of the work: immersive WebGL, full-stack platforms, products. Every piece is running code.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="black"
      suppressHydrationWarning
      className={`${grotesk.variable} ${serif.variable} ${mono.variable}`}
    >
      <body className="grain">
        <ThemeProvider>
          <LangProvider>
            <SmoothScroll />
            <Nav />
            {children}
          </LangProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
