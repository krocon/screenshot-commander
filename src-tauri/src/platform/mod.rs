//! Everything that differs between operating systems lives behind this
//! module. The rest of the backend (and the whole UI) only sees the functions
//! declared here.

use serde::Serialize;

use crate::error::AppResult;
use crate::geometry::NativeUnit;

#[cfg(target_os = "linux")]
pub mod linux;
#[cfg(target_os = "macos")]
pub mod macos;

/// How a screen region is selected on this system.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum CaptureMode {
    /// Our own dimmed overlay on top of a frozen screenshot of each display.
    Overlay,
    /// The desktop's own selection UI via the XDG desktop portal (Wayland).
    #[cfg_attr(not(target_os = "linux"), allow(dead_code))]
    Portal,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum PermissionState {
    #[cfg_attr(not(target_os = "macos"), allow(dead_code))]
    Granted,
    #[cfg_attr(not(target_os = "macos"), allow(dead_code))]
    Denied,
    /// The platform has no screen recording permission.
    #[cfg_attr(target_os = "macos", allow(dead_code))]
    NotRequired,
}

/// What the current system can do; shown to the user where it matters.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Capabilities {
    pub os: &'static str,
    /// `x11` or `wayland` on Linux.
    pub session: Option<&'static str>,
    pub capture_mode: CaptureMode,
    /// Whether the app can register a system-wide shortcut itself.
    pub global_shortcut: bool,
    pub screen_capture: PermissionState,
}

pub fn capabilities() -> Capabilities {
    Capabilities {
        os: std::env::consts::OS,
        session: session(),
        capture_mode: capture_mode(),
        global_shortcut: global_shortcut_supported(),
        screen_capture: screen_capture_permission(),
    }
}

fn session() -> Option<&'static str> {
    #[cfg(target_os = "linux")]
    {
        Some(if linux::is_wayland() {
            "wayland"
        } else {
            "x11"
        })
    }
    #[cfg(not(target_os = "linux"))]
    {
        None
    }
}

pub fn capture_mode() -> CaptureMode {
    #[cfg(target_os = "linux")]
    if linux::is_wayland() {
        // Wayland clients can neither position windows nor grab the screen
        // themselves; the portal is the supported way.
        return CaptureMode::Portal;
    }
    CaptureMode::Overlay
}

pub fn global_shortcut_supported() -> bool {
    // Global hotkeys are implemented with X11 key grabs on Linux. Under
    // Wayland they would only fire while an XWayland window has focus.
    #[cfg(target_os = "linux")]
    {
        !linux::is_wayland()
    }
    #[cfg(not(target_os = "linux"))]
    {
        true
    }
}

pub fn screen_capture_permission() -> PermissionState {
    #[cfg(target_os = "macos")]
    {
        if macos::screen_capture_allowed() {
            PermissionState::Granted
        } else {
            PermissionState::Denied
        }
    }
    #[cfg(not(target_os = "macos"))]
    {
        PermissionState::NotRequired
    }
}

/// Fails with `PermissionDenied` when the OS will not let us see the screen.
/// On macOS the first failing call also triggers the system prompt.
pub fn ensure_capture_permission() -> AppResult<()> {
    #[cfg(target_os = "macos")]
    {
        macos::ensure_screen_capture()
    }
    #[cfg(not(target_os = "macos"))]
    {
        Ok(())
    }
}

/// Opens the OS settings page where screen recording can be allowed.
pub fn open_privacy_settings() -> AppResult<()> {
    #[cfg(target_os = "macos")]
    {
        macos::open_screen_capture_settings()
    }
    #[cfg(not(target_os = "macos"))]
    {
        Ok(())
    }
}

/// Unit in which the capture library reports display origins.
pub fn native_unit() -> NativeUnit {
    if cfg!(target_os = "macos") {
        NativeUnit::Points
    } else if cfg!(target_os = "linux") {
        NativeUnit::ScaledByNative
    } else {
        NativeUnit::Physical
    }
}
