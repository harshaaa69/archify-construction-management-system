
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ARCHIFY | Build Beyond",
    template: "%s | ARCHIFY",
  },
  description:
    "ARCHIFY brings construction projects, teams, plans, materials and progress together in one connected management platform.",
  applicationName: "ARCHIFY - Construction Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
