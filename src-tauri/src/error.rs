use serde::{Serialize, Serializer};

/// Error type returned to the frontend. Anything that can be converted to
/// `anyhow::Error` can be `?`-propagated from a Tauri command.
#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("{}", crate::i18n::tr_args("errors.database", &[("detail", &.0.to_string())]))]
    Sqlite(#[from] rusqlite::Error),

    #[error("{}", crate::i18n::tr_args("errors.file", &[("detail", &.0.to_string())]))]
    Io(#[from] std::io::Error),

    #[error("{}", crate::i18n::tr_args("errors.data", &[("detail", &.0.to_string())]))]
    Serde(#[from] serde_json::Error),

    #[error("{}", crate::i18n::tr_args("errors.csv", &[("detail", &.0.to_string())]))]
    Csv(#[from] csv::Error),

    #[error("{0}")]
    Other(String),
}

impl From<anyhow::Error> for AppError {
    fn from(err: anyhow::Error) -> Self {
        AppError::Other(err.to_string())
    }
}

impl From<String> for AppError {
    fn from(s: String) -> Self {
        AppError::Other(s)
    }
}

impl From<&str> for AppError {
    fn from(s: &str) -> Self {
        AppError::Other(s.to_string())
    }
}

// Serialize as a simple string so the frontend gets a readable message.
impl Serialize for AppError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        serializer.serialize_str(&self.to_string())
    }
}

pub type AppResult<T> = Result<T, AppError>;
