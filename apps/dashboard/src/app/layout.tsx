import type { ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemePresetSync } from "@/components/theme-preset-sync";
import { getThemePresetInitScript } from "@/lib/theme-preset-script";
import "./globals.css";

export const metadata = {
  title: "Trading UI Lab",
  description: "Real-time trading UI rendering-performance portfolio",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {/* eslint-disable-next-line @next/next/no-sync-scripts -- must run before paint to avoid a flash of the wrong theme preset. */}
        <script dangerouslySetInnerHTML={{ __html: getThemePresetInitScript() }} />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <ThemePresetSync />
          <AppHeader />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
