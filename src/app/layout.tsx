import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Poppins, Inter } from "next/font/google";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Evenly — Split expenses, keep friendships",
  description:
    "Track and split shared expenses among friends, roommates, couples, and travel groups. No forgotten amounts, no awkward follow-ups.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${poppins.variable} ${inter.variable}`}>
      <body
        className="min-h-screen antialiased"
        style={{
          fontFamily:
            "var(--font-inter), ui-sans-serif, system-ui, -apple-system, sans-serif",
          background: "#ffffff",
          color: "#0f172a",
        }}
      >
        {children}
      </body>
    </html>
  );
}
