import { gradeBand } from "@/lib/grade";
import type { ScanSummary } from "@/lib/store";

const W = 640;
const H = 140;
const PAD = { l: 34, r: 16, t: 14, b: 22 };

/** Score over time for one site, oldest on the left. Pure SVG, no client JavaScript. */
export function HistoryChart({ scans }: { scans: ScanSummary[] }) {
  const points = [...scans].reverse();
  if (points.length < 2) return null;
  const max = Math.max(110, ...points.map((p) => p.score));
  const x = (i: number) => PAD.l + (i / (points.length - 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - Math.max(0, v) / max) * (H - PAD.t - PAD.b);
  const line = points.map((p, i) => `${x(i).toFixed(1)},${y(p.score).toFixed(1)}`).join(" ");
  const first = new Date(points[0]!.at).toISOString().slice(0, 10);
  const last = new Date(points[points.length - 1]!.at).toISOString().slice(0, 10);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Score history: ${points.map((p) => p.score).join(", ")}`}>
      {[0, 50, 100].map((v) => (
        <g key={v}>
          <line className="chart-grid" x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} />
          <text className="chart-label" x={PAD.l - 6} y={y(v) + 4} textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      <polyline className="chart-line" points={line} fill="none" strokeWidth="2.5" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={p.at} className={`chart-dot ${gradeBand(p.grade)}`} cx={x(i)} cy={y(p.score)} r="4.5">
          <title>{`${new Date(p.at).toUTCString()}: ${p.grade} (${p.score})`}</title>
        </circle>
      ))}
      <text className="chart-label" x={PAD.l} y={H - 4}>
        {first}
      </text>
      <text className="chart-label" x={W - PAD.r} y={H - 4} textAnchor="end">
        {last}
      </text>
    </svg>
  );
}
