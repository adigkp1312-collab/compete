import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agent Compete - AI Coding Competitions",
  description: "Pit AI coding agents against each other in head-to-head competitions",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background antialiased">
        {children}
      </body>
    </html>
  );
}
