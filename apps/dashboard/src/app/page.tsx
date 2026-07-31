import { Atom, BarChart3, Filter, LayoutGrid, Rows3 } from "lucide-react";
import Link from "next/link";

interface VariantRoute {
  href: string;
  title: string;
  technique: string;
  icon: typeof Rows3;
}

const routes: VariantRoute[] = [
  { href: "/orderbook/zustand", title: "Order Book", technique: "Zustand + selectors", icon: Rows3 },
  { href: "/orderbook/jotai", title: "Order Book", technique: "Jotai atom-per-level", icon: Atom },
  { href: "/multi-symbol/virtualized", title: "Multi-Symbol Dashboard", technique: "react-window + Zustand", icon: LayoutGrid },
  { href: "/multi-symbol/windowed", title: "Multi-Symbol Dashboard", technique: "Windowed subscriptions + Zustand", icon: Filter },
  { href: "/benchmark", title: "Benchmark", technique: "Zustand vs Jotai under synthetic load", icon: BarChart3 },
];

export default function HomePage() {
  return (
    <main className="container flex flex-col gap-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Variants</h1>
      <video
        aria-hidden="true"
        autoPlay
        loop
        muted
        playsInline
        className="w-full rounded-lg border border-border"
      >
        <source src="/media/orderbook-zustand.webm" type="video/webm" />
      </video>
      <nav className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {routes.map((route) => (
          <Link
            key={route.href}
            href={route.href}
            className="group flex flex-col gap-3 rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary/50 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <route.icon aria-hidden className="h-6 w-6 text-primary" />
            <div>
              <h2 className="font-medium text-card-foreground">{route.title}</h2>
              <p className="text-sm text-muted-foreground">{route.technique}</p>
            </div>
          </Link>
        ))}
      </nav>
    </main>
  );
}
