//! Shared backend state. One mutex, short critical sections, and no window
//! or OS calls while it is held.

use std::collections::HashSet;
use std::sync::{Arc, Mutex, MutexGuard};

use image::RgbaImage;
use serde::Serialize;

use crate::capture::DisplayTarget;
use crate::clipboard::Clipboard;
use crate::error::AppError;
use crate::settings::Settings;
use crate::shortcut::ShortcutStatus;

/// The screenshot currently open in the editor. The pixels never change;
/// annotations live in the frontend until export.
pub struct Shot {
    pub id: u64,
    pub image: RgbaImage,
    /// The untouched screenshot as PNG (shown in the editor, and exported
    /// as-is when there are no annotations).
    pub png: Vec<u8>,
    pub scale_factor: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ShotInfo {
    pub id: u64,
    /// Size in physical pixels – also the exact size of every export.
    pub width: u32,
    pub height: u32,
    /// Device pixels per logical unit of the display it was taken on.
    pub scale_factor: f64,
}

impl Shot {
    pub fn info(&self) -> ShotInfo {
        ShotInfo {
            id: self.id,
            width: self.image.width(),
            height: self.image.height(),
            scale_factor: self.scale_factor,
        }
    }
}

/// Frozen picture of one display, shown by one overlay window.
pub struct DisplayCapture {
    pub label: String,
    pub target: DisplayTarget,
    pub image: Arc<RgbaImage>,
}

pub struct CaptureSession {
    pub token: u64,
    pub displays: Vec<DisplayCapture>,
    /// Overlay windows that are on screen.
    pub shown: HashSet<String>,
    pub focused: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum Phase {
    #[default]
    Idle,
    /// Capturing the displays / waiting for the portal.
    Preparing,
    /// Overlays are up and the user is dragging a region.
    Selecting,
}

#[derive(Default)]
pub struct Inner {
    pub settings: Settings,
    pub shortcut: ShortcutStatus,
    pub capture_shortcut_id: Option<u32>,
    pub shortcut_paused: bool,
    pub phase: Phase,
    pub session: Option<CaptureSession>,
    pub main_was_visible: bool,
    pub shot: Option<Arc<Shot>>,
    /// Source for shot ids and session tokens.
    pub counter: u64,
    /// The frontend of the main window has loaded.
    pub main_ready: bool,
    /// Do not show the main window on startup (`--hidden` / `--capture`).
    pub start_hidden: bool,
    /// Screenshot whose editor window is waiting to be shown.
    pub pending_present: Option<u64>,
    /// An error that happened before the frontend could listen for it.
    pub pending_error: Option<AppError>,
    /// The last capture attempt was blocked by macOS Screen Recording permission.
    pub permission_denied: bool,
}

#[derive(Default)]
pub struct AppState {
    inner: Mutex<Inner>,
    pub clipboard: Clipboard,
}

impl AppState {
    pub fn lock(&self) -> MutexGuard<'_, Inner> {
        // A panic while holding the lock must not take the whole app down.
        self.inner.lock().unwrap_or_else(|e| e.into_inner())
    }

    /// Whether `shortcut_id` is the active, non-paused capture shortcut.
    pub fn is_capture_shortcut(&self, shortcut_id: u32) -> bool {
        let inner = self.lock();
        inner.capture_shortcut_id == Some(shortcut_id) && !inner.shortcut_paused
    }
}
