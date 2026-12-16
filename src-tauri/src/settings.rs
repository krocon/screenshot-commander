//! User settings: a small JSON file in the app's config directory.
//!
//! Every field has a sensible default so the app is usable on first start.
//! Unknown or broken values are replaced by defaults instead of failing.

use std::fs;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::error::{AppError, AppResult, ErrorCode};

pub const COLOR_RED: &str = "#F04438";
pub const COLOR_YELLOW: &str = "#FACC15";

pub const MIN_HIGHLIGHT_OPACITY: f64 = 0.15;
pub const MAX_HIGHLIGHT_OPACITY: f64 = 0.8;
pub const DEFAULT_HIGHLIGHT_OPACITY: f64 = 0.4;

/// Freehand line width in logical pixels.
pub const MIN_PEN_WIDTH: f64 = 2.0;
pub const MAX_PEN_WIDTH: f64 = 24.0;
pub const DEFAULT_PEN_WIDTH: f64 = 6.0;

const FILE_NAME: &str = "settings.json";

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    /// Accelerator such as `Ctrl+Shift+4`. Empty means "use the platform default".
    pub shortcut: String,
    /// Folder the save dialog starts in. `None` uses the Pictures folder.
    pub save_directory: Option<String>,
    pub arrow_color: String,
    pub text_color: String,
    pub highlight_color: String,
    pub highlight_opacity: f64,
    pub pen_color: String,
    /// Width of freehand lines in logical pixels.
    pub pen_width: f64,
    pub cross_color: String,
    pub line_color: String,
    /// `auto` (follow the system) or a language code such as `de`.
    pub language: String,
    /// Hide the editor after a successful copy.
    pub close_after_copy: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            shortcut: String::new(),
            save_directory: None,
            arrow_color: COLOR_RED.to_owned(),
            text_color: COLOR_RED.to_owned(),
            highlight_color: COLOR_YELLOW.to_owned(),
            highlight_opacity: DEFAULT_HIGHLIGHT_OPACITY,
            pen_color: COLOR_RED.to_owned(),
            pen_width: DEFAULT_PEN_WIDTH,
            cross_color: COLOR_RED.to_owned(),
            line_color: COLOR_RED.to_owned(),
            language: crate::i18n::AUTO.to_owned(),
            close_after_copy: false,
        }
    }
}

impl Settings {
    /// Replaces invalid values with defaults and normalises the rest.
    pub fn sanitized(mut self, default_shortcut: &str) -> Self {
        let defaults = Settings::default();

        self.shortcut = self.shortcut.trim().to_owned();
        if self.shortcut.is_empty() {
            self.shortcut = default_shortcut.to_owned();
        }

        self.save_directory = self
            .save_directory
            .map(|dir| dir.trim().to_owned())
            .filter(|dir| !dir.is_empty());

        for (color, fallback) in [
            (&mut self.arrow_color, defaults.arrow_color),
            (&mut self.text_color, defaults.text_color),
            (&mut self.highlight_color, defaults.highlight_color),
            (&mut self.pen_color, defaults.pen_color),
            (&mut self.cross_color, defaults.cross_color),
            (&mut self.line_color, defaults.line_color),
        ] {
            *color = normalize_color(color).unwrap_or(fallback);
        }

        self.highlight_opacity = if self.highlight_opacity.is_finite() {
            self.highlight_opacity
                .clamp(MIN_HIGHLIGHT_OPACITY, MAX_HIGHLIGHT_OPACITY)
        } else {
            DEFAULT_HIGHLIGHT_OPACITY
        };

        self.pen_width = if self.pen_width.is_finite() {
            self.pen_width.clamp(MIN_PEN_WIDTH, MAX_PEN_WIDTH).round()
        } else {
            DEFAULT_PEN_WIDTH
        };

        self.language = crate::i18n::sanitize_setting(&self.language);

        self
    }
}

/// Accepts `#RRGGBB` (any case) and returns it upper-cased.
pub fn normalize_color(value: &str) -> Option<String> {
    let value = value.trim();
    let hex = value.strip_prefix('#')?;
    if hex.len() == 6 && hex.chars().all(|c| c.is_ascii_hexdigit()) {
        Some(format!("#{}", hex.to_ascii_uppercase()))
    } else {
        None
    }
}

fn settings_path(app: &AppHandle) -> AppResult<PathBuf> {
    let dir = app.path().app_config_dir().map_err(|e| {
        AppError::new(
            ErrorCode::SettingsFailed,
            format!("no config directory: {e}"),
        )
    })?;
    Ok(dir.join(FILE_NAME))
}

/// Loads the settings; any problem results in defaults (and a log entry).
pub fn load(app: &AppHandle, default_shortcut: &str) -> Settings {
    let stored = settings_path(app)
        .ok()
        .and_then(|path| read_file(&path))
        .unwrap_or_default();
    stored.sanitized(default_shortcut)
}

fn read_file(path: &Path) -> Option<Settings> {
    let text = match fs::read_to_string(path) {
        Ok(text) => text,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return None,
        Err(e) => {
            log::warn!("cannot read {}: {e}", path.display());
            return None;
        }
    };
    match serde_json::from_str(&text) {
        Ok(settings) => Some(settings),
        Err(e) => {
            log::warn!("ignoring malformed {}: {e}", path.display());
            None
        }
    }
}

pub fn save(app: &AppHandle, settings: &Settings) -> AppResult<()> {
    let path = settings_path(app)?;
    write_file(&path, settings)
}

fn write_file(path: &Path, settings: &Settings) -> AppResult<()> {
    let failed = |e: std::io::Error| {
        AppError::new(
            ErrorCode::SettingsFailed,
            format!("{}: {e}", path.display()),
        )
    };

    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir).map_err(failed)?;
    }
    let json = serde_json::to_string_pretty(settings)
        .map_err(|e| AppError::new(ErrorCode::SettingsFailed, e.to_string()))?;

    // Write to a sibling file first so a crash never leaves a half-written file.
    let temp = path.with_extension("json.tmp");
    fs::write(&temp, json).map_err(failed)?;
    fs::rename(&temp, path).map_err(failed)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defaults_match_the_product_spec() {
        let settings = Settings::default().sanitized("Ctrl+Shift+4");
        assert_eq!(settings.shortcut, "Ctrl+Shift+4");
        assert_eq!(settings.arrow_color, "#F04438");
        assert_eq!(settings.text_color, "#F04438");
        assert_eq!(settings.highlight_color, "#FACC15");
        assert!((0.35..=0.45).contains(&settings.highlight_opacity));
        assert!(!settings.close_after_copy);
        assert_eq!(settings.save_directory, None);
        assert_eq!(settings.pen_color, "#F04438");
        assert_eq!(settings.cross_color, "#F04438");
        assert_eq!(settings.line_color, "#F04438");
        // Thick enough to be seen at a glance.
        assert!(settings.pen_width >= 5.0);
        assert_eq!(settings.language, "auto");
    }

    #[test]
    fn invalid_values_fall_back_to_defaults() {
        let settings = Settings {
            shortcut: "   ".into(),
            save_directory: Some("  ".into()),
            arrow_color: "red".into(),
            text_color: "#12345".into(),
            highlight_color: "#16a34a".into(),
            highlight_opacity: 7.0,
            pen_color: "blue".into(),
            pen_width: 500.0,
            cross_color: "orange".into(),
            line_color: "#16a34a".into(),
            language: "Klingon".into(),
            close_after_copy: true,
        }
        .sanitized("Ctrl+Shift+4");

        assert_eq!(settings.shortcut, "Ctrl+Shift+4");
        assert_eq!(settings.save_directory, None);
        assert_eq!(settings.arrow_color, COLOR_RED);
        assert_eq!(settings.text_color, COLOR_RED);
        assert_eq!(settings.highlight_color, "#16A34A");
        assert_eq!(settings.highlight_opacity, MAX_HIGHLIGHT_OPACITY);
        assert_eq!(settings.pen_color, COLOR_RED);
        assert_eq!(settings.pen_width, MAX_PEN_WIDTH);
        assert_eq!(settings.cross_color, COLOR_RED);
        assert_eq!(settings.line_color, "#16A34A");
        assert_eq!(settings.language, "auto");
        assert!(settings.close_after_copy);
    }

    #[test]
    fn nan_values_are_replaced() {
        let settings = Settings {
            highlight_opacity: f64::NAN,
            pen_width: f64::NAN,
            ..Settings::default()
        }
        .sanitized("Ctrl+Shift+4");
        assert_eq!(settings.highlight_opacity, DEFAULT_HIGHLIGHT_OPACITY);
        assert_eq!(settings.pen_width, DEFAULT_PEN_WIDTH);
    }

    #[test]
    fn pen_width_and_language_are_normalised() {
        let settings = Settings {
            pen_width: 0.4,
            language: " PL ".into(),
            ..Settings::default()
        }
        .sanitized("Ctrl+Shift+4");
        assert_eq!(settings.pen_width, MIN_PEN_WIDTH);
        assert_eq!(settings.language, "pl");

        let settings = Settings {
            pen_width: 7.6,
            ..Settings::default()
        }
        .sanitized("Ctrl+Shift+4");
        assert_eq!(settings.pen_width, 8.0);
    }

    #[test]
    fn partial_and_unknown_json_is_accepted() {
        let settings: Settings =
            serde_json::from_str(r#"{"closeAfterCopy":true,"futureOption":42}"#).unwrap();
        assert!(settings.close_after_copy);
        assert_eq!(settings.arrow_color, COLOR_RED);
    }

    #[test]
    fn settings_survive_a_roundtrip_on_disk() {
        let dir = std::env::temp_dir().join(format!("sc-settings-test-{}", std::process::id()));
        let path = dir.join(FILE_NAME);
        let settings = Settings {
            shortcut: "Alt+Shift+S".into(),
            save_directory: Some("/tmp/shots".into()),
            highlight_opacity: 0.35,
            close_after_copy: true,
            ..Settings::default()
        };

        write_file(&path, &settings).unwrap();
        assert_eq!(read_file(&path), Some(settings));

        fs::write(&path, "{ not json").unwrap();
        assert_eq!(read_file(&path), None);
        assert_eq!(read_file(&dir.join("missing.json")), None);

        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn colors_are_normalised() {
        assert_eq!(normalize_color(" #facc15 ").as_deref(), Some("#FACC15"));
        assert_eq!(normalize_color("#GGGGGG"), None);
        assert_eq!(normalize_color("FACC15"), None);
    }
}
