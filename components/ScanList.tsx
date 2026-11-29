import type { ScanSummary } from "@/lib/store";
import { timeAgo } from "@/lib/time";
import Link from "next/link";
import { GradeChip } from "./Grade";

export function ScanList({ scans, empty, show = "time" }: { scans: ScanSummary[]; empty: string; show?: "time" | "score" }) {
  if (!scans.length) return <p className="empty">{empty}</p>;
  const now = Date.now();
  return (
    <ul className="scan-list">
      {scans.map((s) => (
        <li key={s.host}>
          <Link href={`/r/${s.host}`}>
            <GradeChip grade={s.grade} />
            <span className="scan-host">{s.host}</span>
            <span className="scan-meta">{show === "score" ? `${s.score} pts` : timeAgo(s.at, now)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
