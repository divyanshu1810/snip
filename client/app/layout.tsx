import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "./lib/auth-context";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://snip.io"),
  title: {
    default: "Snip — Enterprise Microservices URL Shortener",
    template: "%s | Snip",
  },
  description:
    "Shorten, manage, and track your URLs with a blazing-fast, enterprise-grade URL shortener. Powered by Spring Boot, gRPC, and Redis.",
  keywords: [
    "URL shortener",
    "link shortener",
    "Base62 encoding",
    "Snowflake ID",
    "gRPC microservices",
    "Redis cache",
    "analytics dashboard",
    "secure links",
    "high-performance redirection",
  ],
  authors: [{ name: "Snip Team", url: "https://snip.io" }],
  creator: "Snip Inc.",
  publisher: "Snip Inc.",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://snip.io",
    title: "Snip — Enterprise Microservices URL Shortener",
    description:
      "Shorten, manage, and track your URLs with a blazing-fast, enterprise-grade URL shortener. Powered by Spring Boot, gRPC, and Redis.",
    siteName: "Snip",
    images: [
      {
        url: "/image.png",
        width: 1200,
        height: 630,
        alt: "Snip Dashboard Preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Snip — Enterprise Microservices URL Shortener",
    description:
      "Shorten, manage, and track your URLs with a blazing-fast, enterprise-grade URL shortener.",
    images: ["/image.png"],
    creator: "@snip_io",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col mesh-bg">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
