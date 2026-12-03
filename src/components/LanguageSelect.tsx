import { useTranslation } from "react-i18next";
import { ChevronDown, Languages } from "lucide-react";

import { changeLanguage, LANGUAGES } from "../i18n";

/** Sidebar dropdown listing every bundled language by its own name. */
export default function LanguageSelect() {
  const { t, i18n } = useTranslation();

  async function onChange(code: string) {
    try {
      await changeLanguage(code);
    } catch (e) {
      // Comes from Rust, already in the current language.
      window.alert(String(e));
    }
  }

  return (
    // Styled like the sidebar's nav items. `appearance-none` drops the native
    // widget look (WebKitGTK draws a grey system box otherwise).
    <label className="relative flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 focus-within:bg-slate-100">
      <Languages className="h-4 w-4 shrink-0" />
      <select
        aria-label={t("nav.language")}
        title={t("nav.language")}
        className="min-w-0 flex-1 cursor-pointer appearance-none border-0 bg-transparent p-0 pr-6 font-medium text-inherit outline-none"
        value={i18n.resolvedLanguage}
        onChange={(e) => onChange(e.target.value)}
      >
        {LANGUAGES.map(({ code, name }) => (
          <option key={code} value={code} lang={code}>
            {name}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-slate-400" />
    </label>
  );
}
