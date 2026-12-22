import type {OptimizedStop, SmartBin} from '../types.ts';

interface HubballiMapProps {
  bins: SmartBin[];
  selectedBinId?: string | null;
  onSelectBin?: (binId: string) => void;
  routeStops?: OptimizedStop[];
  depotName?: string;
}

const HUBBALLI_LABELS = [
  {name: 'Unkal', x: 24, y: 12},
  {name: 'Navanagar', x: 14, y: 37},
  {name: 'Vidyanagar', x: 33, y: 22},
  {name: 'Keshwapur', x: 67, y: 25},
  {name: 'Gokul Road', x: 20, y: 65},
  {name: 'Deshpande Nagar', x: 56, y: 41},
  {name: 'Old Hubballi', x: 52, y: 82},
  {name: 'Gadag Road', x: 81, y: 55},
];

const DEPOT_X = 48;
const DEPOT_Y = 50;

function statusFill(bin: SmartBin): string {
  if (bin.fillLevel >= 80) return '#dc2626';
  if (bin.fillLevel >= 55) return '#d97706';
  return '#16a34a';
}

export function HubballiMap({
  bins,
  selectedBinId,
  onSelectBin,
  routeStops = [],
  depotName = 'Karwar Road Depot',
}: HubballiMapProps) {
  const stopOrderMap = new Map<string, number>();
  routeStops.forEach((s) => stopOrderMap.set(s.binId, s.order));

  const routePath =
    routeStops.length > 0
      ? [
          `${DEPOT_X * 6},${DEPOT_Y * 3.8}`,
          ...routeStops.map((s) => `${s.mapX * 6},${s.mapY * 3.8}`),
          `${DEPOT_X * 6},${DEPOT_Y * 3.8}`,
        ].join(' ')
      : '';

  return (
    <div className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100/70">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
        <span className="font-medium text-slate-800">Schematic Hubballi Ward Grid</span>
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-red-600" aria-hidden="true" />
            Critical (80%+)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-600" aria-hidden="true" />
            Warning (55–79%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-green-600" aria-hidden="true" />
            Normal (&lt;55%)
          </span>
        </div>
      </div>

      <svg
        viewBox="0 0 600 380"
        className="block h-auto w-full"
        role="img"
        aria-label="Schematic map of simulated smart waste bins across Hubballi localities"
      >
        <rect x="0" y="0" width="600" height="380" fill="#f1f5f9" />

        {/* Subtle ward grid */}
        <g stroke="#e2e8f0" strokeWidth="1">
          <line x1="120" y1="0" x2="120" y2="380" />
          <line x1="240" y1="0" x2="240" y2="380" />
          <line x1="360" y1="0" x2="360" y2="380" />
          <line x1="480" y1="0" x2="480" y2="380" />
          <line x1="0" y1="95" x2="600" y2="95" />
          <line x1="0" y1="190" x2="600" y2="190" />
          <line x1="0" y1="285" x2="600" y2="285" />
        </g>

        {/* Simplified arterial corridors (NH48 / Gokul Rd / Gadag Rd / Old Hubballi) */}
        <g fill="none" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round">
          <path d="M 35 20 Q 150 95 258 160 T 340 365" />
          <path d="M 20 230 Q 180 205 288 190 T 580 245" />
          <path d="M 288 190 Q 370 140 530 105" />
          <path d="M 288 190 Q 250 120 190 45" />
        </g>

        {/* Unkal lake stylized polygon */}
        <path
          d="M 118 48 C 142 36, 178 44, 184 68 C 188 86, 162 94, 134 86 C 110 78, 102 58, 118 48 Z"
          fill="#dbeafe"
          stroke="#93c5fd"
          strokeWidth="1.2"
        />

        {/* Ward locality labels */}
        <g fill="#64748b" fontSize="11" fontWeight="500" fontFamily="DM Sans, sans-serif">
          {HUBBALLI_LABELS.map((loc) => (
            <text key={loc.name} x={loc.x * 6} y={loc.y * 3.8} textAnchor="middle">
              {loc.name}
            </text>
          ))}
        </g>

        {/* Optimized route path */}
        {routePath && (
          <polyline
            points={routePath}
            fill="none"
            stroke="#0f5c4d"
            strokeWidth="2.5"
            strokeDasharray="6 4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Depot node */}
        <g transform={`translate(${DEPOT_X * 6}, ${DEPOT_Y * 3.8})`}>
          <rect x="-8" y="-8" width="16" height="16" rx="3" fill="#0f172a" stroke="#ffffff" strokeWidth="2" />
          <text x="0" y="21" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="600" fontFamily="DM Sans, sans-serif">
            {depotName}
          </text>
        </g>

        {/* Smart bin pins */}
        {bins.map((bin) => {
          const x = bin.mapX * 6;
          const y = bin.mapY * 3.8;
          const isSelected = selectedBinId === bin.id;
          const stopNumber = stopOrderMap.get(bin.id);
          const color = statusFill(bin);

          return (
            <g
              key={bin.id}
              transform={`translate(${x}, ${y})`}
              onClick={() => onSelectBin?.(bin.id)}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={`${bin.label}, ${bin.fillLevel}% full`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectBin?.(bin.id);
                }
              }}
            >
              {isSelected && (
                <circle r="15" fill="none" stroke="#0f5c4d" strokeWidth="2.5" opacity="0.85" />
              )}
              <circle
                r={stopNumber ? 11 : 9}
                fill={stopNumber ? '#0f5c4d' : color}
                stroke="#ffffff"
                strokeWidth="2"
              />
              {stopNumber ? (
                <text
                  y="3.5"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {stopNumber}
                </text>
              ) : (
                <title>{`${bin.id} · ${bin.label} (${bin.fillLevel}%)`}</title>
              )}
              {isSelected && (
                <g transform="translate(0, -18)">
                  <rect x="-58" y="-17" width="116" height="20" rx="4" fill="#0f172a" />
                  <text
                    y="-3.5"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {bin.id} · {bin.fillLevel}%
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
