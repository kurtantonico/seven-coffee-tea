import type { Metadata, Viewport } from "next";
import { DM_Sans, Oswald } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });
const oswald = Oswald({ variable: "--font-oswald", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: "Seven Coffee & Tea",
  description: "Order coffee, milk tea and frappe from Seven Coffee & Tea.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#121c16" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dmSans.variable} ${oswald.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
