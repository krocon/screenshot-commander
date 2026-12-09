//! The system-wide capture shortcut (and the temporary Escape grab while the
//! selection overlay is open), built on the official global-shortcut plugin.

use serde::Serialize;
use tauri::{AppHandle, Manager};
use tauri_plugin_global_shortcut::{
    Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutEvent, ShortcutState,
};

use crate::capture;
use crate::error::{AppError, AppResult, ErrorCode};
use crate::platform;
use crate::state::AppState;

/// Works on all three platforms without colliding with system shortcuts.
pub const FALLBACK_ACCELERATOR: &str = "Ctrl+Shift+4";

#[derive(Debug, Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ShortcutStatus {
    pub accelerator: String,
    /// `false` where the app cannot register global shortcuts (Wayland).
    pub supported: bool,
    pub registered: bool,
    /// Why registration failed, if it did.
    pub error: Option<ErrorCode>,
    /// The operating system itself reacts to this combination.
    pub system_conflict: bool,
}

/// Parses an accelerator like `Ctrl+Shift+4` and rejects combinations that
/// would hijack normal typing (a plain letter, or only Shift as modifier).
pub fn parse(accelerator: &str) -> AppResult<Shortcut> {
    let shortcut: Shortcut = accelerator
        .parse()
        .map_err(|e| AppError::new(ErrorCode::ShortcutInvalid, format!("{accelerator:?}: {e}")))?;

    let strong = Modifiers::CONTROL | Modifiers::ALT | Modifiers::SUPER | Modifiers::META;
    if !shortcut.mods.intersects(strong) && !is_function_key(shortcut.key) {
        return Err(AppError::new(
            ErrorCode::ShortcutInvalid,
            format!("{accelerator:?} needs Ctrl, Alt or Cmd/Super"),
        ));
    }
    Ok(shortcut)
}

fn is_function_key(code: Code) -> bool {
    let name = format!("{code:?}");
    name.strip_prefix('F')
        .is_some_and(|rest| !rest.is_empty() && rest.chars().all(|c| c.is_ascii_digit()))
}

/// `Cmd+Shift+4` on macOS when the system screenshot shortcut is switched
/// off, otherwise the conflict-free `Ctrl+Shift+4`.
pub fn default_accelerator(app: &AppHandle) -> String {
    #[cfg(target_os = "macos")]
    {
        const PREFERRED: &str = "Cmd+Shift+4";
        if let Ok(shortcut) = parse(PREFERRED)
            && !system_conflict(app, &shortcut)
        {
            return PREFERRED.to_owned();
        }
    }
    let _ = app;
    FALLBACK_ACCELERATOR.to_owned()
}

fn system_conflict(app: &AppHandle, shortcut: &Shortcut) -> bool {
    #[cfg(target_os = "macos")]
    {
        let home = app.path().home_dir().ok();
        platform::macos::system_screenshot_conflict(shortcut, home.as_deref())
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (app, shortcut);
        false
    }
}

/// Registers the capture shortcut and reports what happened. Never fails:
/// problems end up in the returned status so the UI can explain them.
pub fn activate(app: &AppHandle, accelerator: &str) -> ShortcutStatus {
    let mut status = ShortcutStatus {
        accelerator: accelerator.to_owned(),
        supported: platform::global_shortcut_supported(),
        ..ShortcutStatus::default()
    };
    if !status.supported {
        return status;
    }
    match parse(accelerator).and_then(|shortcut| register(app, shortcut)) {
        Ok(shortcut) => {
            status.registered = true;
            status.system_conflict = system_conflict(app, &shortcut);
        }
        Err(error) => status.error = Some(error.code),
    }
    status
}

fn register(app: &AppHandle, shortcut: Shortcut) -> AppResult<Shortcut> {
    let manager = app.global_shortcut();
    if !manager.is_registered(shortcut) {
        manager.register(shortcut).map_err(|e| {
            AppError::new(
                ErrorCode::ShortcutUnavailable,
                format!("cannot register {shortcut:?}: {e}"),
            )
        })?;
    }
    app.state::<AppState>().lock().capture_shortcut_id = Some(shortcut.id());
    Ok(shortcut)
}

fn unregister(app: &AppHandle, accelerator: &str) {
    if let Ok(shortcut) = accelerator.parse::<Shortcut>() {
        let manager = app.global_shortcut();
        if manager.is_registered(shortcut)
            && let Err(e) = manager.unregister(shortcut)
        {
            log::warn!("cannot unregister {accelerator}: {e}");
        }
    }
    app.state::<AppState>().lock().capture_shortcut_id = None;
}

/// Replaces the active shortcut. If the new one is invalid or taken, the
/// previous one stays active and the error is returned.
pub fn switch(app: &AppHandle, previous: &ShortcutStatus, next: &str) -> AppResult<ShortcutStatus> {
    let shortcut = parse(next)?;
    if !platform::global_shortcut_supported() {
        return Ok(ShortcutStatus {
            accelerator: next.to_owned(),
            ..ShortcutStatus::default()
        });
    }

    if previous.registered {
        unregister(app, &previous.accelerator);
    }
    match register(app, shortcut) {
        Ok(shortcut) => Ok(ShortcutStatus {
            accelerator: next.to_owned(),
            supported: true,
            registered: true,
            error: None,
            system_conflict: system_conflict(app, &shortcut),
        }),
        Err(error) => {
            if previous.registered {
                let _ = activate(app, &previous.accelerator);
            }
            Err(error)
        }
    }
}

/// Temporarily releases the shortcut so the settings UI can record a new
/// key combination (otherwise the OS would swallow the key press).
pub fn set_paused(app: &AppHandle, paused: bool) {
    let state = app.state::<AppState>();
    let status = {
        let mut inner = state.lock();
        if inner.shortcut_paused == paused {
            return;
        }
        inner.shortcut_paused = paused;
        inner.shortcut.clone()
    };
    if !status.registered {
        return;
    }
    if paused {
        unregister(app, &status.accelerator);
    } else {
        let _ = activate(app, &status.accelerator);
    }
}

fn escape() -> Shortcut {
    Shortcut::new(None, Code::Escape)
}

/// While the overlay is open Escape must cancel no matter which window has
/// keyboard focus, so it is grabbed globally for that short time.
pub fn grab_escape(app: &AppHandle) {
    if !platform::global_shortcut_supported() {
        return;
    }
    let manager = app.global_shortcut();
    if !manager.is_registered(escape())
        && let Err(e) = manager.register(escape())
    {
        log::debug!("cannot grab Escape globally: {e}");
    }
}

pub fn release_escape(app: &AppHandle) {
    let manager = app.global_shortcut();
    if manager.is_registered(escape())
        && let Err(e) = manager.unregister(escape())
    {
        log::debug!("cannot release Escape: {e}");
    }
}

/// Handler for every shortcut registered through the plugin.
pub fn handle(app: &AppHandle, shortcut: &Shortcut, event: ShortcutEvent) {
    if !matches!(event.state, ShortcutState::Pressed) {
        return;
    }
    if shortcut.id() == escape().id() {
        capture::cancel(app);
        return;
    }
    if app.state::<AppState>().is_capture_shortcut(shortcut.id()) {
        capture::request(app);
    }
}

pub fn release_all(app: &AppHandle) {
    if let Err(e) = app.global_shortcut().unregister_all() {
        log::debug!("cannot unregister shortcuts: {e}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_accelerators_are_valid() {
        for accelerator in [FALLBACK_ACCELERATOR, "Cmd+Shift+4", "CmdOrCtrl+Shift+4"] {
            assert!(parse(accelerator).is_ok(), "{accelerator}");
        }
    }

    #[test]
    fn accelerators_from_the_recorder_are_accepted() {
        for accelerator in [
            "Alt+Shift+S",
            "Ctrl+Alt+Digit4",
            "Super+Shift+KeyS",
            "F9",
            "Ctrl+F12",
        ] {
            assert!(parse(accelerator).is_ok(), "{accelerator}");
        }
    }

    #[test]
    fn typing_keys_cannot_become_global_shortcuts() {
        for accelerator in ["A", "Shift+4", "Space", "Escape"] {
            let error = parse(accelerator).unwrap_err();
            assert_eq!(error.code, ErrorCode::ShortcutInvalid, "{accelerator}");
        }
    }

    #[test]
    fn garbage_is_rejected() {
        for accelerator in ["", "Ctrl+", "Ctrl+Shift+NotAKey", "Ctrl+A+B"] {
            let error = parse(accelerator).unwrap_err();
            assert_eq!(error.code, ErrorCode::ShortcutInvalid, "{accelerator:?}");
        }
    }

    #[test]
    fn function_keys_are_detected() {
        assert!(is_function_key(Code::F1));
        assert!(is_function_key(Code::F12));
        assert!(!is_function_key(Code::KeyF));
        assert!(!is_function_key(Code::Digit4));
    }
}
