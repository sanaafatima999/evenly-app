import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Evenly - Expense Tracker",
  description: "Track and split shared expenses among friends, roommates, couples, and travel groups",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-card font-sans antialiased">
        {children}
      </body>
    </html>
  );
}