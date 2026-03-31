import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Drippy Dashboard",
  description: "Drippy seller/admin dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-neutral-100 text-neutral-900">{children}</body>
    </html>
  );
}