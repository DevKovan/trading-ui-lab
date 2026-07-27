"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SettingsMenu } from "@/components/settings-menu";

// Which technique a given route demonstrates — shown as a small breadcrumb
// next to the site title rather than baked into each page's own <h1>, so
// switching pairs/interacting with a page doesn't compete with a
// long-winded page title for attention. Add an entry here per new route
// (Jotai, canvas, multi-symbol variants, ...) as they're built.
const ROUTE_LABELS: Record<string, string> = {
  "/orderbook/zustand": "Zustand + selectors",
  "/orderbook/jotai": "Jotai atom-per-level",
};

export function AppHeader() {
  const pathname = usePathname();
  const routeLabel = pathname ? ROUTE_LABELS[pathname] : undefined;

  return (
    <header className="border-b border-border">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="text-lg font-semibold tracking-tight">Trading UI Lab</span>
          {routeLabel ? (
            <span className="text-sm text-muted-foreground">
              <span aria-hidden>/</span> {routeLabel}
            </span>
          ) : null}
        </Link>
        <SettingsMenu />
      </div>
    </header>
  );
}
