import { Atom, Filter, LayoutGrid, Rows3 } from "lucide-react";
import Link from "next/link";

interface Variant {
  n: number;
  title: string;
  description: string;
  href: string;
  icon: typeof Rows3;
}

const VARIANTS: Variant[] = [
  {
    n: 1,
    title: "Order Book: Zustand + selectors",
    description:
      "Fine-grained re-renders via array reconciliation that preserves object identity for unchanged rows.",
    href: "/orderbook/zustand",
    icon: Rows3,
  },
  {
    n: 2,
    title: "Order Book: Jotai atom-per-level",
    description: "Same problem, solved by giving every price level its own atom instead of reconciling an array.",
    href: "/orderbook/jotai",
    icon: Atom,
  },
  {
    n: 3,
    title: "Multi-Symbol: react-window + Zustand",
    description: "DOM cost of an unbounded symbol list (hundreds of live rows), via virtualization.",
    href: "/multi-symbol/virtualized",
    icon: LayoutGrid,
  },
  {
    n: 4,
    title: "Multi-Symbol: windowed subscriptions",
    description: "Network and parse cost, not just DOM cost: subscribing only to symbols in the visible viewport.",
    href: "/multi-symbol/windowed",
    icon: Filter,
  },
];

function VariantCard({ n, title, description, href, icon: Icon }: Variant) {
  return (
    <li>
      <Link
        href={href}
        className="group flex items-start gap-4 rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary/50 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
          {n}
        </span>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Icon aria-hidden className="h-4 w-4 text-primary" />
            <h2 className="font-medium text-card-foreground">{title}</h2>
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </Link>
    </li>
  );
}

export default function Home() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-16">
      <p className="text-sm uppercase tracking-wide text-muted-foreground mb-3">
        Real-time trading UI, rendering-performance lab
      </p>

      <h1 className="text-3xl font-semibold leading-tight mb-6">
        Subscription granularity, not state library choice, determines whether a real-time UI survives
        high-frequency updates.
      </h1>

      <video
        aria-hidden="true"
        autoPlay
        loop
        muted
        playsInline
        className="w-full rounded-lg border border-border mb-6"
      >
        <source src="/media/orderbook-zustand.webm" type="video/webm" />
      </video>

      <p className="text-muted-foreground mb-10 leading-relaxed">
        Four working implementations test that claim directly against a synthetic Binance-shaped feed at up to 5,000
        messages/sec: two order book variants (Zustand vs. Jotai) isolate how a bounded list stays fast, and two
        multi-symbol dashboard variants isolate the DOM and network cost of an unbounded one. Read them in order,
        each isolates a harder version of the same problem than the last.
      </p>

      <ol className="space-y-4 mb-12">
        {VARIANTS.map((variant) => (
          <VariantCard key={variant.href} {...variant} />
        ))}
      </ol>

      <a href="/benchmark" className="block rounded-lg border p-5 hover:bg-muted transition-colors mb-12">
        <p className="font-medium mb-1">Benchmark &rarr;</p>
        <p className="text-sm text-muted-foreground">
          Two studies: Zustand vs. Jotai render cost under synthetic load, and firehose vs. windowed network cost
          under real Binance traffic, with honest methodology caveats.
        </p>
      </a>

      <footer className="text-sm text-muted-foreground border-t pt-6">
        Built by <a href="https://github.com/DevKovan" className="underline">DevKovan</a>
        {" "}&middot;{" "}
        <a href="https://github.com/DevKovan/trading-ui-lab" className="underline">Source</a>
      </footer>
    </main>
  );
}
