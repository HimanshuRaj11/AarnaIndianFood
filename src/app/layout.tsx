import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import NetworkStatusNotifier from "@/components/NetworkStatusNotifier";
import { PrinterProvider } from "@/components/PrinterContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Aarna Indian Food",
  description: "Aarna Indian Food",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/aarna.png", type: "image/png" },
    ],
    apple: "/aarna.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <PrinterProvider>
          <NetworkStatusNotifier />
          {children}
        </PrinterProvider>
      </body>
    </html>
  );
}
