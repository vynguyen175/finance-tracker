import type { Metadata } from "next";
import { Source_Sans_3 } from "next/font/google";
import { Providers } from "@/components/layout/providers";
import "./globals.css";

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "CashFlow - Personal Finance Tracker",
  description: "Track your spending, set budgets, and get smart insights from your TD bank statements.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${sourceSans.variable} font-sans bg-white dark:bg-dark-bg text-gray-900 dark:text-dark-text antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
