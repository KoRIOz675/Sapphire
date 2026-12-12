import { useTranslation } from "react-i18next";

import PageHeader from "../components/PageHeader";

export default function GraphView() {
  const { t } = useTranslation();

  return (
    <div className="flex h-full flex-col">
      <PageHeader title={t("graph.title")} />
    </div>
  );
}
