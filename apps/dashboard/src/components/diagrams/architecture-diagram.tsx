export interface ArchitectureStage {
  label: string;
  detail: string;
}

interface ArchitectureDiagramProps {
  stages: ArchitectureStage[];
}

const BOX_WIDTH = 340;
const BOX_HEIGHT = 68;
const GAP = 36;
const PAD = 16;

/**
 * Vertical box-and-arrow diagram, one box per pipeline stage. Shared shape
 * between both order book variants since the chrome (boxes, arrows, text
 * layout) is identical, only the stage labels differ per store.
 */
export function ArchitectureDiagram({ stages }: ArchitectureDiagramProps) {
  const width = BOX_WIDTH + PAD * 2;
  const height = PAD * 2 + stages.length * BOX_HEIGHT + (stages.length - 1) * GAP;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Architecture diagram"
      className="mx-auto w-full max-w-md"
    >
      <defs>
        <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto">
          <path d="M0,0 L10,5 L0,10 Z" className="fill-muted-foreground" />
        </marker>
      </defs>
      {stages.map((stage, index) => {
        const y = PAD + index * (BOX_HEIGHT + GAP);
        const x = PAD;
        const centerX = x + BOX_WIDTH / 2;
        const isLast = index === stages.length - 1;

        return (
          <g key={stage.label}>
            <rect
              x={x}
              y={y}
              width={BOX_WIDTH}
              height={BOX_HEIGHT}
              rx={8}
              className="fill-card stroke-border"
              strokeWidth={1}
            />
            <text x={centerX} y={y + 26} textAnchor="middle" className="fill-card-foreground text-sm font-medium">
              {stage.label}
            </text>
            <text x={centerX} y={y + 46} textAnchor="middle" className="fill-muted-foreground text-xs">
              {stage.detail}
            </text>
            {!isLast && (
              <line
                x1={centerX}
                y1={y + BOX_HEIGHT}
                x2={centerX}
                y2={y + BOX_HEIGHT + GAP}
                className="stroke-muted-foreground"
                strokeWidth={1.5}
                markerEnd="url(#arrowhead)"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
