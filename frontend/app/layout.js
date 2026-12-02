import { Jost, Vollkorn } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/AppShell";

const vollkorn = Vollkorn({
  variable: "--font-vollkorn",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

const jost = Jost({
  variable: "--font-jost",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

export const metadata = {
  title: "Sonar Bangla Bakery — Bakery Management System",
  description:
    "Mobile-first Bangladeshi bakery operations, sales billing, baki due ledger, manpower shifts, 7-day advances, and stock management.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${jost.variable} ${vollkorn.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
