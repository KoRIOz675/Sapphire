import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ForceGraph2D, { type ForceGraphMethods, type NodeObject } from "react-force-graph-2d";
import { Minus, Plus } from "lucide-react";

import type { GraphData, GraphLink, GraphNode } from "../../graph/buildGraph";
import { carryPositions } from "../../graph/positions";
import { labelColor, nodeColor, nodeRadius, PROJECT_COLOR } from "../../graph/style";

type Node = NodeObject<GraphNode>;

const DIM_ALPHA = 0.15;
const CHARGE_STRENGTH = -40;
const CHARGE_MAX_DISTANCE = 60;
const ZOOM_STEP = 1.25;
const ZOOM_MS = 150;
const ROUTES = { person: "/people", company: "/company", project: "/projects" } as const;

// The library replaces link ends with node objects once the simulation starts.
const endId = (end: unknown): string =>
  typeof end === "object" && end !== null ? (end as { id: string }).id : (end as string);

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function shapePath(ctx: CanvasRenderingContext2D, node: Node) {
  const r = nodeRadius(node);
  const x = node.x ?? 0;
  const y = node.y ?? 0;
  ctx.beginPath();
  if (node.kind === "project") ctx.roundRect(x - r, y - r, 2 * r, 2 * r, r / 3);
  else ctx.arc(x, y, r, 0, 2 * Math.PI);
}

export default function GraphCanvas({ data }: { data: GraphData }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<ForceGraphMethods<Node>>(undefined);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Nodes that stay visible after a filter change start where they were, so the map doesn't reshuffle.
  // The library writes x/y onto the node objects it is given, so the last ones hold the current layout.
  const lastNodesRef = useRef<Node[]>([]);
  const graphData = useMemo(
    () => ({ nodes: carryPositions(data.nodes, lastNodesRef.current), links: data.links }),
    [data],
  );
  useEffect(() => {
    lastNodesRef.current = graphData.nodes;
  }, [graphData]);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height }),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Repulsion only acts between nearby nodes, so separate groups don't push each other far apart.
  const hasSize = size.width > 0;
  useEffect(() => {
    const charge = graphRef.current?.d3Force("charge") as
      | { strength: (s: number) => { distanceMax: (d: number) => void } }
      | undefined;
    if (!charge) return;
    charge.strength(CHARGE_STRENGTH).distanceMax(CHARGE_MAX_DISTANCE);
  }, [hasSize, data]);

  const neighbours = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const l of data.links) {
      const a = endId(l.source);
      const b = endId(l.target);
      if (!map.has(a)) map.set(a, new Set());
      if (!map.has(b)) map.set(b, new Set());
      map.get(a)!.add(b);
      map.get(b)!.add(a);
    }
    return map;
  }, [data]);

  const isHighlighted = (id: string) =>
    hoveredId === null || id === hoveredId || (neighbours.get(hoveredId)?.has(id) ?? false);

  const linkHighlighted = (l: GraphLink) => {
    if (hoveredId === null) return true;
    return endId(l.source) === hoveredId || endId(l.target) === hoveredId;
  };

  const drawNode = (node: Node, ctx: CanvasRenderingContext2D) => {
    const fill = nodeColor(node);
    const r = nodeRadius(node);
    ctx.save();
    ctx.globalAlpha = isHighlighted(node.id) ? 1 : DIM_ALPHA;
    shapePath(ctx, node);
    ctx.fillStyle = fill;
    ctx.fill();
    if (node.kind === "project" && !node.active) {
      ctx.setLineDash([2, 2]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = PROJECT_COLOR;
      ctx.stroke();
    }
    if (node.id === hoveredId) {
      ctx.setLineDash([]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#0f172a";
      ctx.stroke();
    }
    const fontSize = r * (Array.from(node.label).length >= 3 ? 0.7 : 0.9);
    ctx.font = `600 ${fontSize}px "IBM Plex Sans", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = labelColor(fill);
    ctx.fillText(node.label, node.x ?? 0, (node.y ?? 0) + fontSize * 0.05);
    ctx.restore();
  };

  const paintPointerArea = (node: Node, color: string, ctx: CanvasRenderingContext2D) => {
    shapePath(ctx, node);
    ctx.fillStyle = color;
    ctx.fill();
  };

  const zoomBy = (factor: number) => {
    const fg = graphRef.current;
    if (fg) fg.zoom(fg.zoom() * factor, ZOOM_MS);
  };

  // Arrow keys pan (Shift = faster), +/- zoom. Ctrl/Cmd/Alt combos are left to the app.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const fg = graphRef.current;
    if (!fg || e.ctrlKey || e.metaKey || e.altKey) return;
    const zoom = fg.zoom();
    if (e.key === "+" || e.key === "=") zoomBy(ZOOM_STEP);
    else if (e.key === "-") zoomBy(1 / ZOOM_STEP);
    else {
      const step = ((e.shiftKey ? 4 : 1) * 60) / zoom;
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      const move = moves[e.key];
      if (!move) return;
      const c = fg.centerAt();
      fg.centerAt(c.x + move[0], c.y + move[1], ZOOM_MS);
    }
    e.preventDefault();
  };

  return (
    <div
      ref={wrapperRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="absolute inset-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sapphire-400 focus-visible:ring-inset"
    >
      {size.width > 0 && (
        <ForceGraph2D<GraphNode, GraphLink>
          ref={graphRef}
          width={size.width}
          height={size.height}
          graphData={graphData}
          nodeRelSize={1}
          nodeVal={(n) => nodeRadius(n) ** 2}
          nodeCanvasObject={drawNode}
          nodePointerAreaPaint={paintPointerArea}
          nodeLabel={(n) => `${escapeHtml(n.name)} · ${t(`graph.kind.${n.kind}`)}`}
          linkColor={(l) => (linkHighlighted(l) ? "#94a3b8" : "rgba(148,163,184,0.15)")}
          linkWidth={(l) => (hoveredId !== null && linkHighlighted(l) ? 1.5 : 1)}
          onNodeHover={(n) => setHoveredId(n?.id ?? null)}
          onNodeClick={(n) => navigate(`${ROUTES[n.kind]}/${n.entityId}`)}
        />
      )}
      <div className="absolute right-3 bottom-3 flex flex-col overflow-hidden rounded-md border border-slate-200 bg-white/90 shadow-sm">
        <button
          type="button"
          onClick={() => zoomBy(ZOOM_STEP)}
          title={t("graph.zoom_in")}
          aria-label={t("graph.zoom_in")}
          className="p-1.5 text-slate-600 hover:bg-slate-100"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1 / ZOOM_STEP)}
          title={t("graph.zoom_out")}
          aria-label={t("graph.zoom_out")}
          className="border-t border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
        >
          <Minus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
