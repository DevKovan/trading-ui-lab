import { ArrowRight } from "lucide-react";
import Link from "next/link";

interface Study {
  title: string;
  description: string;
  finding: string;
  href: string;
}

const STUDIES: Study[] = [
  {
    title: "Order book: Zustand vs Jotai",
    description:
      "Render cost of a bounded, 20-row order book under synthetic WebSocket load, 100 to 5,000 msg/sec, comparing two state libraries applying the same fine-grained subscription technique.",
    finding: "Both variants hold a flat 120 FPS at every load level. State library choice made no measurable difference.",
    href: "/benchmark/order-book",
  },
  {
    title: "Multi-symbol: firehose vs windowed",
    description:
      "Network cost of an unbounded symbol list under real Binance traffic, comparing a variant that subscribes to every symbol against one that subscribes only to what's visible.",
    finding: "The windowed variant's at-rest network cost runs 15 to 20 times lower than the firehose variant's.",
    href: "/benchmark/multi-symbol",
  },
];

function StudyCard({ title, description, finding, href }: Study) {
  return (
    <li>
      <Link
        href={href}
        className="group flex flex-col gap-2 rounded-lg border border-border bg-card p-6 transition-colors hover:border-primary/50 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-medium text-card-foreground">{title}</h2>
          <ArrowRight
            aria-hidden
            className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
          />
        </div>
        <p className="text-sm text-muted-foreground">{description}</p>
        <p className="text-sm text-card-foreground">{finding}</p>
      </Link>
    </li>
  );
}

export default function BenchmarkPage() {
  return (
    <main className="container flex flex-col gap-8 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Benchmark</h1>
        <p className="text-sm text-muted-foreground">
          Two studies, testing the same claim from two different angles: subscription granularity, not state
          library choice, is what determines whether a real-time UI survives high-frequency updates.
        </p>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2">
        {STUDIES.map((study) => (
          <StudyCard key={study.href} {...study} />
        ))}
      </ul>
    </main>
  );
}
