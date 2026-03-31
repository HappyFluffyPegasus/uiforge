import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UIForge — Game UI Builder",
  description: "Visual UI builder for game developers with AI-ready export",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
