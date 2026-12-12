import { useTranslation } from "react-i18next";

import type { GraphFilters } from "../../graph/buildGraph";
import type { Project } from "../../types";

interface Props {
  filters: GraphFilters;
  projects: Project[];
  onChange: (f: GraphFilters) => void;
}

export default function GraphFiltersBar({ filters, projects, onChange }: Props) {
  const { t } = useTranslation();
  const set = <K extends keyof GraphFilters>(k: K, v: GraphFilters[K]) => onChange({ ...filters, [k]: v });
  const sortedProjects = [...projects].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="mb-3 flex flex-wrap items-end gap-2">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-slate-500">{t("graph.filters.project")}</span>
        <select
          className="input max-w-[220px] h-8 py-0!"
          value={filters.projectId}
          onChange={(e) => set("projectId", e.target.value)}
        >
          <option value="">{t("graph.filters.all_projects")}</option>
          {sortedProjects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-slate-500">{t("graph.filters.status")}</span>
        <select
          className="input max-w-[180px] h-8 py-0!"
          value={filters.projectStatus}
          onChange={(e) => set("projectStatus", e.target.value as GraphFilters["projectStatus"])}
        >
          <option value="">{t("filters.all_statuses")}</option>
          <option value="Active">{t("project.statuses.active")}</option>
          <option value="Inactive">{t("project.statuses.inactive")}</option>
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-slate-500">{t("graph.filters.circle")}</span>
        <select
          className="input max-w-[160px] h-8 py-0!"
          value={filters.circle}
          onChange={(e) => set("circle", e.target.value)}
        >
          <option value="">{t("filters.all_circles")}</option>
          {[1, 2, 3, 4].map((n) => (
            <option key={n} value={n}>
              {t("person.circle_short")} {n}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-slate-500">{t("graph.filters.priority")}</span>
        <select
          className="input max-w-[160px] h-8 py-0!"
          value={filters.priority}
          onChange={(e) => set("priority", e.target.value)}
        >
          <option value="">{t("filters.all_priorities")}</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label className="ml-1 flex h-8 items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={filters.hideUnlinked}
          onChange={(e) => set("hideUnlinked", e.target.checked)}
        />
        {t("graph.filters.hide_unlinked")}
      </label>
    </div>
  );
}
