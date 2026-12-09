//! Structured errors handed to the frontend.
//!
//! The UI only looks at [`ErrorCode`] and shows a short, localized, actionable
//! message for it. `detail` carries the technical cause and is meant for logs.

use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum ErrorCode {
    /// The OS refuses screen recording for this app (macOS privacy setting).
    #[cfg_attr(not(target_os = "macos"), allow(dead_code))]
    PermissionDenied,
    /// Screen capture failed or is not supported in this environment.
    CaptureUnavailable,
    /// The desktop portal needed on Wayland is missing or returned an error.
    #[cfg_attr(not(target_os = "linux"), allow(dead_code))]
    PortalUnavailable,
    NoDisplay,
    SelectionTooSmall,
    /// The screenshot the editor refers to no longer exists.
    NoShot,
    ClipboardUnavailable,
    RenderFailed,
    SaveFailed,
    ShortcutInvalid,
    /// The shortcut is taken by another application or the system.
    ShortcutUnavailable,
    WindowFailed,
    SettingsFailed,
    Internal,
}

#[derive(Debug, Clone, Serialize, thiserror::Error)]
#[error("{code:?}: {detail}")]
pub struct AppError {
    pub code: ErrorCode,
    pub detail: String,
}

impl AppError {
    pub fn new(code: ErrorCode, detail: impl Into<String>) -> Self {
        let error = Self {
            code,
            detail: detail.into(),
        };
        log::warn!("{error}");
        error
    }
}

impl From<tauri::Error> for AppError {
    fn from(error: tauri::Error) -> Self {
        Self::new(ErrorCode::WindowFailed, error.to_string())
    }
}

pub type AppResult<T> = Result<T, AppError>;
