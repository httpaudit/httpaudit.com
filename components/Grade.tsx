import { gradeBand } from "@/lib/grade";

export function GradeChip({ grade }: { grade: string }) {
  return (
    <span className={`chip ${gradeBand(grade)}`} aria-label={`Grade ${grade}`}>
      {grade}
    </span>
  );
}

const R = 52;
const C = 2 * Math.PI * R;

/** The grade in a ring that fills with the score (capped at 100). Sized with attributes, not inline styles, for the CSP. */
export function ScoreRing({ grade, score }: { grade: string; score: number }) {
  const filled = (Math.max(0, Math.min(100, score)) / 100) * C;
  return (
    <svg className={`ring ${gradeBand(grade)}`} viewBox="0 0 120 120" width="120" height="120" role="img" aria-label={`Grade ${grade}, score ${score}`}>
      <circle className="ring-track" cx="60" cy="60" r={R} fill="none" strokeWidth="10" />
      <circle
        className="ring-fill"
        cx="60"
        cy="60"
        r={R}
        fill="none"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${filled.toFixed(1)} ${C.toFixed(1)}`}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="62" textAnchor="middle" dominantBaseline="middle" className="ring-grade">
        {grade}
      </text>
      <text x="60" y="88" textAnchor="middle" className="ring-score">
        {score}
      </text>
    </svg>
  );
}
