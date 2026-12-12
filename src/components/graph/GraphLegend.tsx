import { useTranslation } from "react-i18next";

import {
  COMPANY_COLORS,
  PERSON_COLORS,
  PROJECT_COLOR,
  PROJECT_INACTIVE_COLOR,
  UNSET_COLOR,
} from "../../graph/style";

function Scale({ title, colors, round }: { title: string; colors: string[]; round: boolean }) {
  const { t } = useTranslation();
  const shape = round ? "rounded-full" : "rounded-sm";
  return (
    <div>
      <p className="mb-1 font-medium text-slate-700">{title}</p>
      <div className="flex items-center gap-1.5">
        {colors.map((c, i) => (
          <span key={c} className="flex items-center gap-0.5">
            <span className={`inline-block h-3 w-3 ${shape}`} style={{ background: c }} />
            {i + 1}
          </span>
        ))}
        <span className="ml-1 flex items-center gap-0.5">
          <span className={`inline-block h-3 w-3 ${shape}`} style={{ background: UNSET_COLOR }} />
          {t("graph.legend.not_set")}
        </span>
      </div>
    </div>
  );
}

export default function GraphLegend() {
  const { t } = useTranslation();
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 space-y-2 rounded-md border border-slate-200 bg-white/90 p-3 text-xs text-slate-600 shadow-sm">
      <Scale title={t("graph.legend.people")} colors={PERSON_COLORS} round />
      <Scale title={t("graph.legend.companies")} colors={COMPANY_COLORS} round />
      <div>
        <p className="mb-1 font-medium text-slate-700">{t("graph.legend.projects")}</p>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="inline-block h-3 w-3 rounded-sm" style={{ background: PROJECT_COLOR }} />
            {t("project.statuses.active")}
          </span>
          <span className="flex items-center gap-1">
            <span
              className="inline-block h-3 w-3 rounded-sm border border-dashed"
              style={{ background: PROJECT_INACTIVE_COLOR, borderColor: PROJECT_COLOR }}
            />
            {t("project.statuses.inactive")}
          </span>
        </div>
      </div>
    </div>
  );
}
