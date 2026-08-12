export type Severity = "low" | "medium" | "high" | "critical" | "default";

export function severityVariant(severity: string): Severity {
  switch (severity) {
    case "low":
      return "low";
    case "medium":
      return "medium";
    case "high":
      return "high";
    case "critical":
      return "critical";
    default:
      return "default";
  }
}

export function ratingVariant(rating: string | undefined): Severity {
  if (rating === "N/A" || !rating) return "default";
  if (rating === "A" || rating === "B") return "low";
  if (rating === "C") return "medium";
  if (rating === "D") return "high";
  return "critical";
}

export function lossVariant(loss: number): Severity {
  if (loss < 0.15) return "low";
  if (loss < 0.3) return "medium";
  if (loss < 0.5) return "high";
  return "critical";
}

export function severityRank(severity: string): number {
  if (severity === "critical") return 4;
  if (severity === "high") return 3;
  if (severity === "medium") return 2;
  if (severity === "low") return 1;
  return 0;
}

export function stressLoss(result: { currentValueUsd: number; stressedValueUsd: number }): number {
  return result.currentValueUsd > 0
    ? (result.currentValueUsd - result.stressedValueUsd) / result.currentValueUsd
    : 0;
}

export function severityColor(score: number): string {
  if (score < 35) return "bg-emerald-500";
  if (score < 70) return "bg-amber-500";
  return "bg-red-500";
}
