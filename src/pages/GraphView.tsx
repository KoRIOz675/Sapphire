import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import EmptyState from "../components/EmptyState";
import PageHeader from "../components/PageHeader";
import GraphCanvas from "../components/graph/GraphCanvas";
import GraphFiltersBar from "../components/graph/GraphFiltersBar";
import GraphLegend from "../components/graph/GraphLegend";
import { buildGraph, DEFAULT_GRAPH_FILTERS } from "../graph/buildGraph";
import { useCompanies, usePersons, useProjects } from "../hooks";
import type { Company, Person, Project } from "../types";

// Stable fallbacks so the graph isn't rebuilt (and its layout restarted) on every render while loading.
const NO_PERSONS: Person[] = [];
const NO_COMPANIES: Company[] = [];
const NO_PROJECTS: Project[] = [];

export default function GraphView() {
  const { t } = useTranslation();
  const { data: persons = NO_PERSONS, isLoading: loadingPersons } = usePersons();
  const { data: companies = NO_COMPANIES, isLoading: loadingCompanies } = useCompanies();
  const { data: projects = NO_PROJECTS, isLoading: loadingProjects } = useProjects();
  const isLoading = loadingPersons || loadingCompanies || loadingProjects;

  // Filters reset on every visit, like the other pages.
  const [filters, setFilters] = useState(DEFAULT_GRAPH_FILTERS);

  // A fresh graph object on every input change: the library mutates what it is given.
  const data = useMemo(
    () => buildGraph(persons, companies, projects, filters),
    [persons, companies, projects, filters],
  );

  return (
    <div className="flex h-full flex-col">
      <PageHeader title={t("graph.title")} />
      <GraphFiltersBar filters={filters} projects={projects} onChange={setFilters} />
      {isLoading ? (
        <p className="text-slate-500">{t("common.loading")}</p>
      ) : data.nodes.length === 0 ? (
        <EmptyState title={t("graph.empty_title")} description={t("graph.empty_desc")} />
      ) : (
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-slate-200 bg-white">
          <GraphCanvas data={data} />
          <GraphLegend />
        </div>
      )}
    </div>
  );
}
