import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { NavLink } from "@/lib/site-nav";

interface ExplainerLayoutProps {
  title: string;
  technique: string;
  liveHref: string;
  /** Muted looping capture of the live route, shown above the fold. Optional so pages without a recording yet still render. */
  videoSrc?: string;
  /** Sibling variant pages plus the relevant benchmark study, linked at the bottom so a reader isn't stuck bouncing back to the home page between pages. */
  relatedLinks: NavLink[];
  children: ReactNode;
}

/**
 * Shared page shell for the four variant explainer pages. The chrome
 * (container, live-demo link at the top, heading) is genuinely identical
 * between variants; the content each page passes as children is not.
 */
export function ExplainerLayout({ title, technique, liveHref, videoSrc, relatedLinks, children }: ExplainerLayoutProps) {
  return (
    <main className="container flex flex-col gap-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{technique}</p>
        </div>
        <Link
          href={liveHref}
          className="group inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          View live demo
          <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
      {videoSrc ? (
        // Decorative capture of the live route, not a substitute for it — aria-hidden so
        // screen readers skip straight to the explainer content below.
        <video
          aria-hidden="true"
          autoPlay
          loop
          muted
          playsInline
          className="w-full rounded-lg border border-border"
        >
          <source src={videoSrc} type="video/webm" />
        </video>
      ) : null}
      <div className="flex flex-col gap-10">{children}</div>

      <nav aria-label="Related pages" className="border-t border-border pt-8">
        <h2 className="text-sm font-medium text-muted-foreground mb-4">Related</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {relatedLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm transition-colors hover:border-primary/50 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="text-card-foreground">{link.title}</span>
                <ArrowRight
                  aria-hidden
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}

interface ExplainerSectionProps {
  title: string;
  children: ReactNode;
}

export function ExplainerSection({ title, children }: ExplainerSectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-medium tracking-tight">{title}</h2>
      <div className="flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground [&_strong]:text-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs [&_code]:text-foreground">
        {children}
      </div>
    </section>
  );
}

export function ExplainerCard({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-border bg-card p-6">{children}</div>;
}
