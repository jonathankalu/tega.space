import type { Metadata } from "next";
import { Geist, Geist_Mono, Swanky_and_Moo_Moo } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const swanky = Swanky_and_Moo_Moo({
  weight: "400",
  variable: "--font-swanky",
  subsets: ["latin"],
  adjustFontFallback: false,
});

const SITE_TITLE = "Tegha — Product Designer & Researcher";
const SITE_DESCRIPTION =
  "Amenah Oluwatobi Tegha (Tegha) — NIIT-certified Product Designer & Researcher crafting real-world products for startups and companies across Web3, AI, and Fintech. Currently building Boba AI and leveling up into engineering.";

export const metadata: Metadata = {
  metadataBase: new URL("https://tega.space"),
  title: {
    default: SITE_TITLE,
    template: "%s — Tegha",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "Amenah Oluwatobi Tegha",
    "Tegha",
    "Product Designer",
    "Product Researcher",
    "UI Designer",
    "Boba AI",
    "Web3 Design",
    "AI Design",
    "Fintech Design",
    "Portfolio",
  ],
  authors: [{ name: "Amenah Oluwatobi Tegha", url: "https://tega.space" }],
  creator: "Amenah Oluwatobi Tegha",
  openGraph: {
    type: "website",
    url: "https://tega.space",
    siteName: "Tegha",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/assets/PR-1.png",
        width: 1200,
        height: 630,
        alt: "Tegha — Product Designer & Researcher",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    creator: "@iamtegha_",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/assets/PR-1.png"],
  },
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${swanky.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground transition-colors duration-300 overflow-x-hidden">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
