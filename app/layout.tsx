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
  title: {
    default: "PopMovie",
    template: "%s · PopMovie",
  },
  description:
    "A premium, rights-first home for independent cinema and licensed stories.",
  metadataBase: new URL(
    process.env.APP_URL ??
      "https://popmovie-cinema.sandymatthews0450.chatgpt.site",
  ),
  openGraph: {
    title: "PopMovie — Watch beyond the expected",
    description:
      "Independent stories, beautifully found. Discover a more cinematic way to stream.",
    type: "website",
    images: [
      {
        url: "/og.png",
        width: 1536,
        height: 864,
        alt: "PopMovie — Watch beyond the expected",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PopMovie — Watch beyond the expected",
    description: "Independent stories, beautifully found.",
    images: ["/og.png"],
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
