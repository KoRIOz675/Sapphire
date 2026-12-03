import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import { api } from "./api/tauri";

// Every interface string lives in src/locales/<code>.json, one file per
// language, with en.json as the reference. Each file names its language in
// that language under "meta.name". Adding a file is enough: it is picked up
// here and, at compile time, by the Rust side (src-tauri/build.rs).

type LocaleFile = { meta?: { name?: string } } & Record<string, unknown>;

const files = import.meta.glob<LocaleFile>("./locales/*.json", {
  eager: true,
  import: "default",
});

const resources: Record<string, { translation: LocaleFile }> = {};
const languages: { code: string; name: string }[] = [];
for (const [path, messages] of Object.entries(files)) {
  const code = path.replace(/^.*\/([^/]+)\.json$/, "$1");
  resources[code] = { translation: messages };
  languages.push({ code, name: messages.meta?.name ?? code });
}

/** Every bundled language, named in its own language, sorted by that name. */
export const LANGUAGES = languages.sort((a, b) => a.name.localeCompare(b.name));

// Keep <html lang> in step, for screen readers, hyphenation and spell-check.
i18n.on("languageChanged", (lng) => {
  document.documentElement.lang = lng;
});

i18n.use(initReactI18next).init({
  resources,
  lng: "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

/**
 * Apply the language Rust picked at launch (saved choice, else the system
 * language, else English). Falls back to English if Rust can't be reached.
 */
export async function initLanguage(): Promise<void> {
  try {
    const { current } = await api.getLanguage();
    await i18n.changeLanguage(current);
  } catch {
    await i18n.changeLanguage("en");
  }
}

/**
 * Switch the whole app (interface and Rust messages) to `code` and remember
 * it. If saving fails, the language stays as it was and the error is thrown.
 */
export async function changeLanguage(code: string): Promise<void> {
  await api.setLanguage(code);
  await i18n.changeLanguage(code);
}

export default i18n;
