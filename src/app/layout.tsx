import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ROSĒA | Beauty & Wellness",
  description:
    "Discover the art of beauty and wellness at ROSĒA. Premium beauty services, specialists and reservations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="az">
      <body>{children}</body>
    </html>
  );
}