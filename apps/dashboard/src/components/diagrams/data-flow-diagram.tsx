export interface DataFlowRow {
  label: string;
  caption: string;
}

interface DataFlowDiagramProps {
  storeLabel: string;
  storeDetail: string;
  rows: [DataFlowRow, DataFlowRow, DataFlowRow];
  targetIndex: 0 | 1 | 2;
  keyframeId: string;
}

const WIDTH = 600;
const HEIGHT = 220;
const WS_X = 60;
const WS_Y = 110;
const STORE_X = 280;
const STORE_Y = 110;
const ROW_X = 470;
const ROW_WIDTH = 110;
const ROW_HEIGHT = 44;
const ROW_YS: [number, number, number] = [30, 88, 146];

/**
 * Looping demo of one simulated message: WS -> store -> the single row it
 * updates. The other two rows never get a dot and never animate, which is
 * the actual point both variants make (fine-grained reactivity vs a
 * whole-list re-render). Pure SVG/CSS (native <animateMotion> + keyframes,
 * no framer-motion/JS timers) so it costs nothing beyond the markup.
 *
 * keyframeId keeps the two variants' <style> blocks from colliding if this
 * component is ever server-rendered twice on one page.
 */
export function DataFlowDiagram({ storeLabel, storeDetail, rows, targetIndex, keyframeId }: DataFlowDiagramProps) {
  const targetY = ROW_YS[targetIndex] + ROW_HEIGHT / 2;
  const path = `M ${WS_X + 22},${WS_Y} L ${STORE_X - 22},${STORE_Y} L ${STORE_X + 22},${STORE_Y} L ${ROW_X - 14},${targetY}`;

  const storeFlash = `${keyframeId}-store-flash`;
  const rowFlash = `${keyframeId}-row-flash`;

  return (
    <div className="mx-auto w-full max-w-xl">
      <style>{`
        @keyframes ${storeFlash} {
          0%, 28% { opacity: 0.55; }
          38%, 55% { opacity: 1; }
          65%, 100% { opacity: 0.55; }
        }
        @keyframes ${rowFlash} {
          0%, 58% { opacity: 0.4; }
          70%, 85% { opacity: 1; }
          95%, 100% { opacity: 0.4; }
        }
        .${keyframeId}-store { animation: ${storeFlash} 3s ease-in-out infinite; }
        .${keyframeId}-row { animation: ${rowFlash} 3s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .${keyframeId}-store, .${keyframeId}-row { animation: none; opacity: 1; }
          .${keyframeId}-dot { display: none; }
        }
      `}</style>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Animated data flow diagram" className="w-full">
        {/* WS source */}
        <circle cx={WS_X} cy={WS_Y} r={22} className="fill-card stroke-border" strokeWidth={1} />
        <text x={WS_X} y={WS_Y + 4} textAnchor="middle" className="fill-card-foreground text-xs font-medium">
          WS
        </text>
        <text x={WS_X} y={WS_Y + 40} textAnchor="middle" className="fill-muted-foreground text-xs">
          message
        </text>

        {/* connecting line WS -> store (static guide) */}
        <line
          x1={WS_X + 22}
          y1={WS_Y}
          x2={STORE_X - 60}
          y2={STORE_Y}
          className="stroke-border"
          strokeWidth={1}
          strokeDasharray="4 4"
        />

        {/* store */}
        <rect
          x={STORE_X - 60}
          y={STORE_Y - 30}
          width={120}
          height={60}
          rx={8}
          className={`fill-primary/20 stroke-primary ${keyframeId}-store`}
          strokeWidth={1.5}
        />
        <text x={STORE_X} y={STORE_Y - 4} textAnchor="middle" className="fill-card-foreground text-xs font-medium">
          {storeLabel}
        </text>
        <text x={STORE_X} y={STORE_Y + 14} textAnchor="middle" className="fill-muted-foreground text-[10px]">
          {storeDetail}
        </text>

        {/* connecting line store -> target row (static guide) */}
        <line
          x1={STORE_X + 60}
          y1={STORE_Y}
          x2={ROW_X - 14}
          y2={targetY}
          className="stroke-border"
          strokeWidth={1}
          strokeDasharray="4 4"
        />

        {/* rows */}
        {rows.map((row, index) => {
          const y = ROW_YS[index as 0 | 1 | 2];
          const isTarget = index === targetIndex;
          return (
            <g key={row.label}>
              <rect
                x={ROW_X}
                y={y}
                width={ROW_WIDTH}
                height={ROW_HEIGHT}
                rx={6}
                className={isTarget ? `fill-bid/25 stroke-bid ${keyframeId}-row` : "fill-card stroke-border opacity-60"}
                strokeWidth={1.5}
              />
              <text
                x={ROW_X + ROW_WIDTH / 2}
                y={y + 18}
                textAnchor="middle"
                className="fill-card-foreground text-xs font-medium"
              >
                {row.label}
              </text>
              <text
                x={ROW_X + ROW_WIDTH / 2}
                y={y + 34}
                textAnchor="middle"
                className="fill-muted-foreground text-[9px]"
              >
                {row.caption}
              </text>
            </g>
          );
        })}

        {/* traveling dot: WS -> store -> only the target row */}
        <circle r={6} className={`fill-primary ${keyframeId}-dot`}>
          <animateMotion
            dur="3s"
            repeatCount="indefinite"
            keyPoints="0;0.35;0.55;1"
            keyTimes="0;0.35;0.55;1"
            path={path}
          />
        </circle>
      </svg>
    </div>
  );
}
