import type { LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";

export interface ArchitectureStage {
  label: string;
  detail: string;
  icon: LucideIcon;
  /** Accent identifying this stage's layer in the pipeline (network vs. resilience vs. store, etc). */
  accent: "network" | "resilience" | "batch" | "store" | "render";
}

interface ArchitectureDiagramProps {
  stages: ArchitectureStage[];
  /** Disambiguates this instance's <style> keyframes from a second diagram on the same page. */
  keyframeId: string;
}

// Fixed hsl() strings, not Tailwind classes — these drive a CSS custom
// property consumed by the flash keyframe below, which needs a concrete
// color value, not a class name. Chosen to read clearly against both light
// and dark card backgrounds; unrelated to (and doesn't need to track) the
// theme preset system, since these are diagram-only accent colors.
const ACCENT_COLOR: Record<ArchitectureStage["accent"], string> = {
  network: "203 89% 53%",
  resilience: "262 83% 66%",
  batch: "38 92% 50%",
  store: "142 71% 45%",
  render: "0 72% 51%",
};

const ACCENT_BORDER_CLASS: Record<ArchitectureStage["accent"], string> = {
  network: "border-l-[hsl(203_89%_53%)]",
  resilience: "border-l-[hsl(262_83%_66%)]",
  batch: "border-l-[hsl(38_92%_50%)]",
  store: "border-l-[hsl(142_71%_45%)]",
  render: "border-l-[hsl(0_72%_51%)]",
};

const ACCENT_ICON_CLASS: Record<ArchitectureStage["accent"], string> = {
  network: "text-[hsl(203_89%_53%)]",
  resilience: "text-[hsl(262_83%_66%)]",
  batch: "text-[hsl(38_92%_50%)]",
  store: "text-[hsl(142_71%_45%)]",
  render: "text-[hsl(0_72%_51%)]",
};

const RAIL_WIDTH = 40;

/**
 * Vertical pipeline: one box per stage, an icon + accent per layer (network
 * / resilience / batch / store / render), and a pulse that travels down a
 * rail behind the boxes in a continuous loop, flashing each box's border as
 * it arrives — reads as one continuously flowing system, not a static org
 * chart. Shared shape between both order book variants; only stages differ.
 *
 * Every box is auto-height (no fixed pixel height): label and detail text
 * wrap instead of clipping, so a long stage name on a narrow screen grows
 * the box instead of overflowing it. The rail and pulse are positioned with
 * percentages (0%/100% of the rail's own height), not pixel math against an
 * assumed box height, so they stay correct regardless of how tall any box
 * actually renders at a given viewport width.
 */
export function ArchitectureDiagram({ stages, keyframeId }: ArchitectureDiagramProps) {
  const loopDuration = Math.max(stages.length * 0.85, 3);
  const flashClass = `${keyframeId}-flash`;
  const pulseClass = `${keyframeId}-pulse`;

  return (
    <div className="mx-auto w-full max-w-xl">
      <style>{`
        @keyframes ${pulseClass} {
          0% { top: 0%; opacity: 0; }
          3% { opacity: 1; }
          96% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
        @keyframes ${flashClass} {
          0%, 88%, 100% { border-color: hsl(var(--border)); box-shadow: none; }
          6%, 16% { box-shadow: 0 0 0 3px var(--flash-color); }
        }
        .${pulseClass} { animation: ${pulseClass} ${loopDuration}s linear infinite; }
        .${flashClass} { animation: ${flashClass} ${loopDuration}s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .${pulseClass} { animation: none; opacity: 0; }
          .${flashClass} { animation: none; }
        }
      `}</style>

      <div className="relative" role="img" aria-label="Architecture diagram">
        <div className="pointer-events-none absolute inset-y-4" style={{ left: RAIL_WIDTH / 2 }} aria-hidden>
          <div className="h-full w-px border-l-2 border-dashed border-border" />
          <div
            className={`absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ${pulseClass}`}
            style={{ left: 1 }}
          />
        </div>

        <div className="flex flex-col gap-6" style={{ paddingLeft: RAIL_WIDTH }} aria-hidden>
          {stages.map((stage, index) => {
            const Icon = stage.icon;
            return (
              <div
                key={stage.label}
                data-testid="architecture-stage"
                className={`${flashClass} flex items-start gap-3 rounded-lg border border-l-4 ${ACCENT_BORDER_CLASS[stage.accent]} bg-card p-3 sm:p-4`}
                style={
                  {
                    animationDelay: `${(index / stages.length) * loopDuration}s`,
                    "--flash-color": `hsl(${ACCENT_COLOR[stage.accent]} / 0.35)`,
                  } as CSSProperties
                }
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted sm:h-9 sm:w-9 ${ACCENT_ICON_CLASS[stage.accent]}`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="break-words text-sm font-medium leading-snug text-card-foreground">
                    {stage.label}
                  </div>
                  <div className="text-xs leading-snug text-muted-foreground">{stage.detail}</div>
                </div>
                <div className="shrink-0 self-start pt-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                  {String(index + 1).padStart(2, "0")}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
