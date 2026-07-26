import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

const routes = [{ href: "/orderbook/zustand", label: "Order Book — Zustand + selectors" }];

export default function HomePage() {
  return (
    <main className="container flex min-h-screen flex-col gap-6 py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold tracking-tight">Trading UI Lab</h1>
        <ThemeToggle />
      </div>
      <nav className="flex flex-col gap-3">
        {routes.map((route) => (
          <Button key={route.href} asChild variant="secondary" className="w-fit justify-start">
            <Link href={route.href}>{route.label}</Link>
          </Button>
        ))}
      </nav>
    </main>
  );
}
