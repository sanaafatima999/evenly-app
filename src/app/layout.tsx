import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Poppins, Inter, Playfair_Display } from "next/font/google";
import PwaProvider from "~/components/pwa/PwaProvider";
import AiAssistant from "~/components/AiAssistant";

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

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Evenly — Split expenses, keep friendships",
  description:
    "Track and split shared expenses among friends, roommates, couples, and travel groups. No forgotten amounts, no awkward follow-ups.",
  applicationName: "Evenly",
  appleWebApp: {
    capable: true,
    title: "Evenly",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#f6ede4",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${inter.variable} ${playfair.variable}`}
    >
      <body
        className="min-h-screen antialiased"
        style={{
          fontFamily:
            "var(--font-inter), ui-sans-serif, system-ui, -apple-system, sans-serif",
          background: "#ffffff",
          color: "#0f172a",
        }}
      >
        <PwaProvider />
        {children}
        <AiAssistant />
      </body>
    </html>
  );
}
