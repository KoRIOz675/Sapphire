// Turns the CRM entities into the nodes and links drawn by the Graph page.
// Type-only imports: this file is also run directly by `node --test`.
import type { Company, Person, Project, ProjectStatus } from "../types";

export type GraphNodeKind = "person" | "company" | "project";
export type GraphLinkKind = "employment" | "source" | "parent" | "project";

export interface GraphNode {
  /** `${kind}:${entityId}` */
  id: string;
  kind: GraphNodeKind;
  entityId: string;
  /** Text drawn inside the node. */
  label: string;
  /** Full name, for the tooltip. */
  name: string;
  /** Person: circle of relation; company: priority; project: null. */
  level: number | null;
  /** Project: status is Active; other kinds: always true. */
  active: boolean;
}

export interface GraphLink {
  source: string;
  target: string;
  kind: GraphLinkKind;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

export interface GraphFilters {
  /** "" = all projects */
  projectId: string;
  /** "" = all statuses */
  projectStatus: "" | ProjectStatus;
  /** "" | "1".."4" */
  circle: string;
  /** "" | "1".."5" */
  priority: string;
  hideUnlinked: boolean;
}

export const DEFAULT_GRAPH_FILTERS: GraphFilters = {
  projectId: "",
  projectStatus: "",
  circle: "",
  priority: "",
  hideUnlinked: false,
};

const firstChars = (s: string, n: number) => Array.from(s.trim()).slice(0, n).join("").toUpperCase();

/** "John", "Smith" → "JS"; "?" when both names are blank. */
export function personInitials(firstName: string, lastName: string): string {
  return firstChars(firstName, 1) + firstChars(lastName, 1) || "?";
}

/** First 3 characters of a name, uppercased; "?" when blank. */
export function shortName(name: string): string {
  return firstChars(name, 3) || "?";
}

const nodeId = (kind: GraphNodeKind, id: string) => `${kind}:${id}`;

export function buildGraph(
  persons: Person[],
  companies: Company[],
  projects: Project[],
  filters: GraphFilters,
): GraphData {
  // 1. Every node and every link, from the full data.
  const nodes: GraphNode[] = [
    ...persons.map((p) => ({
      id: nodeId("person", p.id),
      kind: "person" as const,
      entityId: p.id,
      label: personInitials(p.firstName, p.lastName),
      name: `${p.firstName} ${p.lastName}`.trim() || "?",
      level: p.circleOfRelation ?? null,
      active: true,
    })),
    ...companies.map((c) => ({
      id: nodeId("company", c.id),
      kind: "company" as const,
      entityId: c.id,
      label: shortName(c.name),
      name: c.name,
      level: c.priority ?? null,
      active: true,
    })),
    ...projects.map((pr) => ({
      id: nodeId("project", pr.id),
      kind: "project" as const,
      entityId: pr.id,
      label: shortName(pr.name),
      name: pr.name,
      level: null,
      active: pr.status === "Active",
    })),
  ];
  const known = new Set(nodes.map((n) => n.id));

  const candidates: GraphLink[] = [];
  for (const p of persons) {
    if (p.currentCompanyId)
      candidates.push({ source: nodeId("person", p.id), target: nodeId("company", p.currentCompanyId), kind: "employment" });
    if (p.primarySourceId)
      candidates.push({ source: nodeId("person", p.id), target: nodeId("person", p.primarySourceId), kind: "source" });
  }
  for (const c of companies) {
    if (c.parentCompanyId)
      candidates.push({ source: nodeId("company", c.id), target: nodeId("company", c.parentCompanyId), kind: "parent" });
  }
  for (const pr of projects) {
    for (const cid of pr.companyIds)
      candidates.push({ source: nodeId("project", pr.id), target: nodeId("company", cid), kind: "project" });
  }
  const links = candidates.filter((l) => l.source !== l.target && known.has(l.source) && known.has(l.target));

  // 2. Nodes with at least one relation in the data (before any filter).
  const linked = new Set(links.flatMap((l) => [l.source, l.target]));

  // 3. Visible nodes.
  const selectedProject = projects.find((pr) => pr.id === filters.projectId);
  let inProject: Set<string> | null = null;
  if (selectedProject) {
    const companyIds = new Set(selectedProject.companyIds);
    inProject = new Set([
      nodeId("project", selectedProject.id),
      ...selectedProject.companyIds.map((id) => nodeId("company", id)),
      ...persons
        .filter((p) => p.currentCompanyId && companyIds.has(p.currentCompanyId))
        .map((p) => nodeId("person", p.id)),
    ]);
  }

  // The status filter hides a project's whole branch: its companies (unless they are also in a
  // shown project) and their employees. Companies in no project, and their people, stay.
  const statusHidden = new Set<string>();
  if (filters.projectStatus) {
    const shownProjects = new Map<string, boolean>(); // company id → in at least one shown project
    for (const pr of projects) {
      const shown = pr.status === filters.projectStatus;
      for (const cid of pr.companyIds) shownProjects.set(cid, (shownProjects.get(cid) ?? false) || shown);
    }
    for (const [cid, inShown] of shownProjects) if (!inShown) statusHidden.add(nodeId("company", cid));
    for (const p of persons)
      if (p.currentCompanyId && statusHidden.has(nodeId("company", p.currentCompanyId)))
        statusHidden.add(nodeId("person", p.id));
  }

  const visible = nodes.filter((n) => {
    if (inProject && !inProject.has(n.id)) return false;
    if (statusHidden.has(n.id)) return false;
    if (n.kind === "project" && filters.projectStatus && (n.active ? "Active" : "Inactive") !== filters.projectStatus)
      return false;
    if (n.kind === "person" && filters.circle && String(n.level) !== filters.circle) return false;
    if (n.kind === "company" && filters.priority && String(n.level) !== filters.priority) return false;
    if (filters.hideUnlinked && !linked.has(n.id)) return false;
    return true;
  });
  const visibleIds = new Set(visible.map((n) => n.id));

  // 4. Links between visible nodes only; objects are fresh on every call.
  return {
    nodes: visible,
    links: links.filter((l) => visibleIds.has(l.source) && visibleIds.has(l.target)),
  };
}
