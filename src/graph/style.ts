// Colours and sizes of the graph nodes. Level 1 (closest circle / highest priority) is darkest.
import type { GraphNode } from "./buildGraph";

/** Index = circle of relation - 1. */
export const PERSON_COLORS = ["#1e3a8a", "#2563eb", "#60a5fa", "#bfdbfe"];
/** Index = priority - 1. */
export const COMPANY_COLORS = ["#92400e", "#d97706", "#f59e0b", "#fbbf24", "#fde68a"];
export const UNSET_COLOR = "#94a3b8";
export const PROJECT_COLOR = "#7c3aed";
export const PROJECT_INACTIVE_COLOR = "#c4b5fd";

export const PERSON_RADIUS = 6;
/** Projects use the same size. */
export const COMPANY_RADIUS = 8;

const DARK_FILLS = new Set([...PERSON_COLORS.slice(0, 2), ...COMPANY_COLORS.slice(0, 2), PROJECT_COLOR]);

export function nodeColor(n: GraphNode): string {
  if (n.kind === "project") return n.active ? PROJECT_COLOR : PROJECT_INACTIVE_COLOR;
  const scale = n.kind === "person" ? PERSON_COLORS : COMPANY_COLORS;
  return (n.level != null && scale[n.level - 1]) || UNSET_COLOR;
}

/** Text colour readable on top of a node fill. */
export function labelColor(fill: string): string {
  return DARK_FILLS.has(fill) ? "#ffffff" : "#0f172a";
}

export function nodeRadius(n: GraphNode): number {
  return n.kind === "person" ? PERSON_RADIUS : COMPANY_RADIUS;
}
