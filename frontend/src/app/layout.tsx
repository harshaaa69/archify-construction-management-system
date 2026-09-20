import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ARCHIFY - Construction Management System",
  description:
    "Construction project management, monitoring and intelligent prediction platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}