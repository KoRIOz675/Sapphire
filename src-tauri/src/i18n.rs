//! Translations for messages produced in Rust (errors, the startup window).
//!
//! The interface and Rust share the same files: every `src/locales/<code>.json`
//! is embedded at compile time by `build.rs`. Keys are dotted paths
//! (`errors.csv_open`) and placeholders use the i18next syntax, `{{name}}`.

use std::collections::HashMap;
use std::sync::{OnceLock, RwLock};

use serde::Serialize;

include!(concat!(env!("OUT_DIR"), "/locales.rs"));

/// Used when nothing else matches, and as the fallback for missing keys.
pub const DEFAULT_LANGUAGE: &str = "en";

/// A bundled language, named in its own language (`meta.name`).
#[derive(Debug, Clone, Serialize)]
pub struct Language {
    pub code: String,
    pub name: String,
}

type Messages = HashMap<String, String>;

/// Every bundled language, parsed once into flat `key → text` maps.
fn catalog() -> &'static HashMap<&'static str, Messages> {
    static CATALOG: OnceLock<HashMap<&'static str, Messages>> = OnceLock::new();
    CATALOG.get_or_init(|| {
        LOCALES
            .iter()
            .map(|(code, json)| {
                let value: serde_json::Value = serde_json::from_str(json)
                    .unwrap_or_else(|e| panic!("src/locales/{code}.json is not valid JSON: {e}"));
                let mut messages = Messages::new();
                flatten("", &value, &mut messages);
                (*code, messages)
            })
            .collect()
    })
}

fn flatten(prefix: &str, value: &serde_json::Value, out: &mut Messages) {
    match value {
        serde_json::Value::Object(map) => {
            for (key, child) in map {
                let path = if prefix.is_empty() {
                    key.clone()
                } else {
                    format!("{prefix}.{key}")
                };
                flatten(&path, child, out);
            }
        }
        serde_json::Value::String(text) => {
            out.insert(prefix.to_string(), text.clone());
        }
        other => {
            out.insert(prefix.to_string(), other.to_string());
        }
    }
}

/// The flat messages of one language, if it is bundled.
pub(crate) fn flat_messages(lang: &str) -> Option<&'static Messages> {
    catalog().get(lang)
}

pub fn is_available(code: &str) -> bool {
    catalog().contains_key(code)
}

/// Bundled languages, sorted by their own name.
pub fn available() -> Vec<Language> {
    let mut languages: Vec<Language> = catalog()
        .iter()
        .map(|(code, messages)| Language {
            code: code.to_string(),
            name: messages
                .get("meta.name")
                .cloned()
                .unwrap_or_else(|| code.to_string()),
        })
        .collect();
    languages.sort_by_key(|l| l.name.to_lowercase());
    languages
}

/// The message for `key` in `lang`, with `{{name}}` placeholders replaced.
/// Falls back to English, then to the key itself.
pub fn tr_in(lang: &str, key: &str, args: &[(&str, &str)]) -> String {
    let text = flat_messages(lang)
        .and_then(|m| m.get(key))
        .or_else(|| flat_messages(DEFAULT_LANGUAGE).and_then(|m| m.get(key)));
    let Some(text) = text else {
        return key.to_string();
    };
    args.iter().fold(text.clone(), |acc, (name, value)| {
        acc.replace(&format!("{{{{{name}}}}}"), value)
    })
}

fn current_cell() -> &'static RwLock<String> {
    static CURRENT: OnceLock<RwLock<String>> = OnceLock::new();
    CURRENT.get_or_init(|| RwLock::new(DEFAULT_LANGUAGE.to_string()))
}

/// The language messages are currently produced in.
pub fn current() -> String {
    current_cell()
        .read()
        .map(|c| c.clone())
        .unwrap_or_else(|_| DEFAULT_LANGUAGE.to_string())
}

/// Switch the current language. Unknown codes are ignored.
pub fn set_current(code: &str) {
    if !is_available(code) {
        return;
    }
    if let Ok(mut current) = current_cell().write() {
        *current = code.to_string();
    }
}

/// The message for `key` in the current language.
pub fn tr(key: &str) -> String {
    tr_in(&current(), key, &[])
}

/// The message for `key` in the current language, with placeholders replaced.
pub fn tr_args(key: &str, args: &[(&str, &str)]) -> String {
    tr_in(&current(), key, args)
}

/// Bundled language matching a locale tag such as `fr-FR`, `fr_FR.UTF-8` or
/// `FR`: the full tag first, then its primary subtag.
fn match_tag(tag: &str) -> Option<String> {
    let tag = tag.trim().to_lowercase();
    let tag = tag
        .split(['.', '@'])
        .next()
        .unwrap_or_default()
        .replace('_', "-");
    if tag.is_empty() {
        return None;
    }
    if is_available(&tag) {
        return Some(tag);
    }
    let primary = tag.split('-').next().unwrap_or_default();
    is_available(primary).then(|| primary.to_string())
}

/// Language to use: the saved choice if bundled, else the system language,
/// else English.
pub fn resolve_language(saved: Option<&str>, system: Option<&str>) -> String {
    saved
        .filter(|code| is_available(code))
        .map(str::to_string)
        .or_else(|| system.and_then(match_tag))
        .unwrap_or_else(|| DEFAULT_LANGUAGE.to_string())
}

/// Pick the language at launch: the choice saved in db_config.json, else the
/// system language, else English. The system language is not saved, so the
/// app keeps following it until the user picks one.
pub fn init(config_dir: &std::path::Path) {
    let config = crate::startup::read_config(config_dir);
    let saved = config.get("language").and_then(|v| v.as_str());
    let system = sys_locale::get_locale();
    set_current(&resolve_language(saved, system.as_deref()));
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::BTreeSet;

    #[test]
    fn tr_in_returns_english_text() {
        assert_eq!(tr_in("en", "nav.settings", &[]), "Settings");
    }

    #[test]
    fn tr_in_falls_back_to_english_then_key() {
        assert_eq!(tr_in("xx", "nav.settings", &[]), "Settings");
        assert_eq!(tr_in("en", "no.such.key", &[]), "no.such.key");
    }

    #[test]
    fn tr_in_interpolates_placeholders() {
        // settings.action_failed is "Failed: {{message}}" in en.json
        assert_eq!(
            tr_in("en", "settings.action_failed", &[("message", "boom")]),
            "Failed: boom"
        );
    }

    #[test]
    fn available_lists_english_with_its_own_name() {
        assert!(available()
            .iter()
            .any(|l| l.code == "en" && l.name == "English"));
    }

    #[test]
    fn resolve_prefers_saved_then_system_then_english() {
        assert_eq!(resolve_language(Some("en"), Some("xx-XX")), "en");
        assert_eq!(resolve_language(Some("zz"), Some("en-GB")), "en");
        assert_eq!(resolve_language(None, Some("en_US.UTF-8")), "en");
        assert_eq!(resolve_language(None, Some("EN-us")), "en");
        assert_eq!(resolve_language(None, Some("C")), "en");
        assert_eq!(resolve_language(None, Some("")), "en");
        assert_eq!(resolve_language(None, None), "en");
        assert_eq!(resolve_language(None, Some("fr_FR.UTF-8")), "fr");
        assert_eq!(resolve_language(None, Some("fr-CA")), "fr");
        assert_eq!(resolve_language(Some("fr"), Some("en-US")), "fr");
    }

    #[test]
    fn french_translates_a_rust_message() {
        assert_eq!(tr_in("fr", "startup.quit", &[]), "Quitter");
        assert_eq!(
            tr_in("fr", "errors.csv_open", &[("detail", "os error 2")]),
            "Impossible d'ouvrir le fichier CSV : os error 2"
        );
    }

    #[test]
    fn available_lists_french_with_its_own_name() {
        assert!(available()
            .iter()
            .any(|l| l.code == "fr" && l.name == "Français"));
    }

    /// The `{{name}}` placeholders in a message, as a set.
    fn placeholders(text: &str) -> BTreeSet<String> {
        let mut found = BTreeSet::new();
        let mut rest = text;
        while let Some(start) = rest.find("{{") {
            let after = &rest[start + 2..];
            let Some(end) = after.find("}}") else { break };
            found.insert(after[..end].trim().to_string());
            rest = &after[end + 2..];
        }
        found
    }

    #[test]
    fn every_locale_matches_english_keys_and_placeholders() {
        let english = flat_messages("en").expect("en.json is bundled");
        for (code, _) in LOCALES {
            assert!(
                (2..=3).contains(&code.len()) && code.bytes().all(|b| b.is_ascii_lowercase()),
                "locale file name `{code}.json` must be a lowercase ISO 639 code"
            );
            let messages = flat_messages(code).unwrap();
            let name = messages.get("meta.name").map(|s| s.trim());
            assert!(
                name.is_some_and(|n| !n.is_empty()),
                "{code}.json needs a non-empty meta.name"
            );

            let missing: Vec<_> = english
                .keys()
                .filter(|k| !messages.contains_key(*k))
                .collect();
            let extra: Vec<_> = messages
                .keys()
                .filter(|k| !english.contains_key(*k))
                .collect();
            assert!(missing.is_empty(), "{code}.json is missing: {missing:?}");
            assert!(
                extra.is_empty(),
                "{code}.json has keys not in en.json: {extra:?}"
            );

            for (key, text) in english {
                assert_eq!(
                    placeholders(&messages[key]),
                    placeholders(text),
                    "{code}.json `{key}` must use the same {{{{placeholders}}}} as en.json"
                );
            }
        }
    }

    /// Keys passed as string literals to `tr(…)` / `tr_args(…)` in `src/`.
    fn keys_used_in_rust() -> BTreeSet<String> {
        fn walk(dir: &std::path::Path, files: &mut Vec<std::path::PathBuf>) {
            for entry in std::fs::read_dir(dir).unwrap() {
                let path = entry.unwrap().path();
                if path.is_dir() {
                    walk(&path, files);
                } else if path.extension().is_some_and(|e| e == "rs") {
                    files.push(path);
                }
            }
        }
        let mut files = Vec::new();
        walk(
            &std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("src"),
            &mut files,
        );

        // Built with concat! so this function doesn't match itself.
        let needles = [concat!("tr", "("), concat!("tr_args", "(")];
        let mut keys = BTreeSet::new();
        for file in files {
            let source = std::fs::read_to_string(&file).unwrap();
            for needle in needles {
                for (at, _) in source.match_indices(needle) {
                    let before = source[..at].chars().next_back();
                    if before.is_some_and(|c| c.is_alphanumeric() || c == '_') {
                        continue;
                    }
                    let rest = source[at + needle.len()..].trim_start();
                    let Some(rest) = rest.strip_prefix('"') else {
                        continue;
                    };
                    if let Some(end) = rest.find('"') {
                        keys.insert(rest[..end].to_string());
                    }
                }
            }
        }
        keys
    }

    #[test]
    fn every_key_used_in_rust_exists_in_english() {
        let english = flat_messages("en").unwrap();
        let used = keys_used_in_rust();
        let missing: Vec<_> = used.iter().filter(|k| !english.contains_key(*k)).collect();
        assert!(
            missing.is_empty(),
            "keys used in Rust but missing from en.json: {missing:?}"
        );
        assert!(
            used.len() >= 25,
            "expected every Rust message to go through tr/tr_args, found only {} keys: {used:?}",
            used.len()
        );
    }
}
