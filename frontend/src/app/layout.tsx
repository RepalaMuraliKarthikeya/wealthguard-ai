import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WEALTHGUARD AI — Portfolio Risk & Market Anomaly Detection",
  description: "Production-Grade Full-Stack AI Fintech Risk Analytics Platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
