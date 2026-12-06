import type { SessionEntry } from "@earendil-works/pi-coding-agent";

function usageCost(value: unknown): number {
  if (!value || typeof value !== "object") return 0;
  const cost = (value as { cost?: unknown }).cost;
  const total = typeof cost === "number"
    ? cost
    : cost && typeof cost === "object"
      ? (cost as { total?: unknown }).total
      : undefined;
  return typeof total === "number" && Number.isFinite(total) && total >= 0
    ? total
    : 0;
}

/** Sum usage recorded on this branch, not costs embedded in tool details. */
export function calculateSessionCost(entries: readonly SessionEntry[]): number {
  let total = 0;
  for (const entry of entries) {
    if (
      entry.type === "message" &&
      (entry.message.role === "assistant" || entry.message.role === "toolResult")
    ) {
      total += usageCost(entry.message.usage);
    } else if (
      entry.type === "compaction" || entry.type === "branch_summary" ||
      entry.type === "usage"
    ) {
      total += usageCost(entry.usage);
    }
  }
  return total;
}
