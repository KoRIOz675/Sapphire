// Keeps the layout stable across filter changes: nodes still visible start where they were.
// No runtime imports: this file is also run directly by `node --test`.

interface Placed {
  id: string;
  x?: number;
  y?: number;
}

/** New node objects, each with the x/y it had in `prev` when it was already placed. */
export function carryPositions<T extends { id: string }>(
  next: readonly T[],
  prev: readonly Placed[],
): (T & { x?: number; y?: number })[] {
  const last = new Map<string, { x: number; y: number }>();
  for (const n of prev) if (n.x !== undefined && n.y !== undefined) last.set(n.id, { x: n.x, y: n.y });
  return next.map((n) => ({ ...n, ...last.get(n.id) }));
}
