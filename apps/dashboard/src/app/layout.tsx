import type { ReactNode } from "react";

export const metadata = {
  title: "Trading UI Lab",
  description: "Real-time trading UI rendering-performance portfolio",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
