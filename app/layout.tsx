import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nat 5 Maths AI",
  description: "Unlimited AI-powered Nat 5 Maths practice",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}