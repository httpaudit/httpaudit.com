/** Badge colours, matching the usual shields.io scale. */
export function gradeColor(grade: string | undefined): string {
  if (!grade) return "#9f9f9f";
  if (grade === "A+" || grade === "A") return "#44cc11";
  if (grade.startsWith("A")) return "#97ca00";
  if (grade.startsWith("B")) return "#a4a61d";
  if (grade.startsWith("C")) return "#dfb317";
  if (grade.startsWith("D")) return "#fe7d37";
  return "#e05d44";
}

/** A CSS class for the grade's colour band on the site. */
export function gradeBand(grade: string | undefined): string {
  if (!grade) return "band-none";
  if (grade.startsWith("A")) return "band-a";
  if (grade.startsWith("B")) return "band-b";
  if (grade.startsWith("C")) return "band-c";
  if (grade.startsWith("D")) return "band-d";
  return "band-f";
}
