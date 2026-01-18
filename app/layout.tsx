import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dirty Money: Redline",
  description: "Web Racing Sim",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-black overflow-hidden select-none">
        {children}
      </body>
    </html>
  );
}
