import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "Trading UI Lab",
  description: "Real-time trading UI rendering-performance portfolio",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
