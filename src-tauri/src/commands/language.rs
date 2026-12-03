//! The interface language: which one is in use, and the user's choice.

use std::path::Path;

use serde::Serialize;
use tauri::State;

use crate::error::{AppError, AppResult};
use crate::i18n::{self, Language};
use crate::AppState;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LanguageInfo {
    pub current: String,
    pub available: Vec<Language>,
}

pub fn language_info() -> LanguageInfo {
    LanguageInfo {
        current: i18n::current(),
        available: i18n::available(),
    }
}

/// Remember `code` in db_config.json, keeping its other settings.
pub fn save_language(config_dir: &Path, code: &str) -> AppResult<()> {
    if !i18n::is_available(code) {
        return Err(AppError::Other(i18n::tr_args(
            "errors.language_unknown",
            &[("code", code)],
        )));
    }
    crate::startup::update_config(config_dir, "language", serde_json::json!(code))
}

#[tauri::command(async)]
pub fn get_language() -> LanguageInfo {
    language_info()
}

#[tauri::command(async)]
pub fn set_language(state: State<'_, AppState>, code: String) -> AppResult<()> {
    save_language(&state.config_dir, &code)?;
    i18n::set_current(&code);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::startup::{read_config, DB_CONFIG_FILE};

    #[test]
    fn save_language_writes_code_and_keeps_db_path() {
        let dir = tempfile::tempdir().unwrap();
        std::fs::write(
            dir.path().join(DB_CONFIG_FILE),
            r#"{"custom_db_path": "/x/sapphire.db"}"#,
        )
        .unwrap();

        save_language(dir.path(), "en").unwrap();

        let config = read_config(dir.path());
        assert_eq!(config["language"], "en");
        assert_eq!(config["custom_db_path"], "/x/sapphire.db");
    }

    #[test]
    fn save_language_rejects_unknown_code() {
        let dir = tempfile::tempdir().unwrap();
        std::fs::write(dir.path().join(DB_CONFIG_FILE), r#"{"language": "en"}"#).unwrap();

        assert!(save_language(dir.path(), "zz").is_err());

        assert_eq!(read_config(dir.path())["language"], "en");
    }

    #[test]
    fn save_language_over_corrupt_config_succeeds() {
        let dir = tempfile::tempdir().unwrap();
        std::fs::write(dir.path().join(DB_CONFIG_FILE), "not json").unwrap();

        save_language(dir.path(), "en").unwrap();

        assert_eq!(read_config(dir.path())["language"], "en");
    }

    #[test]
    fn language_info_lists_current_and_available() {
        let info = language_info();
        assert!(info.available.iter().any(|l| l.code == "en"));
        assert!(crate::i18n::is_available(&info.current));
    }
}
