export interface DataFlowRow {
  label: string;
  caption: string;
}

interface DataFlowDiagramProps {
  storeLabel: string;
  storeDetail: string;
  rows: DataFlowRow[];
  /** Which row indices actually light up, and when their pulse starts (0-1, fraction of the loop). */
  targets: { index: number; delay: number }[];
  keyframeId: string;
}

const WIDTH = 600;
const HEIGHT_PER_ROW = 46;
const ROW_GAP = 10;
const WS_X = 60;
const STORE_X = 280;
const ROW_X = 470;
const ROW_WIDTH = 116;
const ROW_HEIGHT = 40;
const LOOP_DURATION = 4;

/**
 * Looping demo of several simulated messages: WS -> store -> the specific
 * row each one updates. Rows not named in `targets` never get a dot and
 * never animate — deliberately, that's the actual point both variants make
 * (fine-grained reactivity vs a whole-list re-render). Multiple staggered
 * targets (rather than one) make the point harder to miss: several
 * independent updates land on different rows at different times, and nothing
 * else so much as flickers. Pure SVG/CSS (native <animateMotion> + CSS
 * keyframes, no framer-motion/JS timers) so it costs nothing beyond markup.
 *
 * keyframeId keeps this instance's <style> block from colliding if a second
 * DataFlowDiagram is ever rendered on the same page.
 */
export function DataFlowDiagram({ storeLabel, storeDetail, rows, targets, keyframeId }: DataFlowDiagramProps) {
  const rowStride = ROW_HEIGHT + ROW_GAP;
  const contentHeight = rows.length * rowStride - ROW_GAP;
  const height = Math.max(contentHeight, 120) + 20;
  const wsY = height / 2;
  const storeY = height / 2;
  const rowYs = rows.map((_, i) => (height - contentHeight) / 2 + i * rowStride);

  const storeFlash = `${keyframeId}-store-flash`;
  const rowFlash = `${keyframeId}-row-flash`;

  return (
    <div className="mx-auto w-full max-w-xl overflow-x-auto">
      <style>{`
        @keyframes ${storeFlash} {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 1; }
        }
        @keyframes ${rowFlash} {
          0%, 82%, 100% { opacity: 0.4; }
          8%, 22% { opacity: 1; }
        }
        .${keyframeId}-store { animation: ${storeFlash} 1.1s ease-in-out infinite; }
        .${keyframeId}-row { animation: ${rowFlash} ${LOOP_DURATION}s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .${keyframeId}-store, .${keyframeId}-row { animation: none; opacity: 1; }
          .${keyframeId}-dot { display: none; }
        }
      `}</style>
      {/* min-width keeps the row labels/captions legible: below it the
         diagram would keep shrinking with the viewBox and the text would
         become unreadable, so instead it stops shrinking at a readable
         floor and the wrapper above scrolls horizontally on narrow screens. */}
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        role="img"
        aria-label="Animated data flow diagram"
        className="w-full"
        style={{ minWidth: 520 }}
      >
        {/* WS source */}
        <circle cx={WS_X} cy={wsY} r={22} className="fill-card stroke-border" strokeWidth={1} />
        <text x={WS_X} y={wsY + 4} textAnchor="middle" className="fill-card-foreground text-xs font-medium">
          WS
        </text>
        <text x={WS_X} y={wsY + 40} textAnchor="middle" className="fill-muted-foreground text-xs">
          messages
        </text>

        <line
          x1={WS_X + 22}
          y1={wsY}
          x2={STORE_X - 60}
          y2={storeY}
          className="stroke-border"
          strokeWidth={1}
          strokeDasharray="4 4"
        />

        {/* store */}
        <rect
          x={STORE_X - 60}
          y={storeY - 30}
          width={120}
          height={60}
          rx={8}
          className={`fill-primary/20 stroke-primary ${keyframeId}-store`}
          strokeWidth={1.5}
        />
        <text x={STORE_X} y={storeY - 4} textAnchor="middle" className="fill-card-foreground text-xs font-medium">
          {storeLabel}
        </text>
        <text x={STORE_X} y={storeY + 14} textAnchor="middle" className="fill-muted-foreground text-[10px]">
          {storeDetail}
        </text>

        {/* rows */}
        {rows.map((row, index) => {
          // rowYs is built as rows.map(...) above, so it's always exactly
          // rows.length long — this index is always in bounds.
          const y = rowYs[index]!;
          const target = targets.find((t) => t.index === index);
          const isTarget = target !== undefined;
          return (
            <g key={row.label}>
              <line
                x1={STORE_X + 60}
                y1={storeY}
                x2={ROW_X - 14}
                y2={y + ROW_HEIGHT / 2}
                className={isTarget ? "stroke-border" : "stroke-border/40"}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
              <rect
                x={ROW_X}
                y={y}
                width={ROW_WIDTH}
                height={ROW_HEIGHT}
                rx={6}
                className={isTarget ? `fill-bid/25 stroke-bid ${keyframeId}-row` : "fill-card stroke-border opacity-50"}
                strokeWidth={1.5}
                style={target ? { animationDelay: `${target.delay * LOOP_DURATION}s` } : undefined}
              />
              <text
                x={ROW_X + ROW_WIDTH / 2}
                y={y + 16}
                textAnchor="middle"
                className="fill-card-foreground text-xs font-medium"
              >
                {row.label}
              </text>
              <text
                x={ROW_X + ROW_WIDTH / 2}
                y={y + 31}
                textAnchor="middle"
                className="fill-muted-foreground text-[9px]"
              >
                {row.caption}
              </text>
            </g>
          );
        })}

        {/* one traveling dot per target, staggered so they land at different times */}
        {targets.map((target) => {
          // Callers only ever pass an index within `rows`' bounds.
          const targetY = rowYs[target.index]! + ROW_HEIGHT / 2;
          const path = `M ${WS_X + 22},${wsY} L ${STORE_X - 22},${storeY} L ${STORE_X + 22},${storeY} L ${ROW_X - 14},${targetY}`;
          return (
            <circle key={target.index} r={6} className={`fill-primary ${keyframeId}-dot`}>
              <animateMotion
                dur={`${LOOP_DURATION}s`}
                begin={`${target.delay * LOOP_DURATION}s`}
                repeatCount="indefinite"
                keyPoints="0;0.35;0.55;1;1"
                keyTimes="0;0.35;0.55;0.85;1"
                path={path}
              />
            </circle>
          );
        })}
      </svg>
    </div>
  );
}
