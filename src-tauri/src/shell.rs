//! The main (editor) window: showing, hiding and fitting it to a screenshot.

use std::thread;
use std::time::Duration;

use tauri::{AppHandle, Emitter, Manager, WebviewWindow};

use crate::capture::DisplayTarget;
use crate::error::{AppError, AppResult, ErrorCode};
use crate::geometry;
use crate::state::{AppState, ShotInfo};

pub const MAIN: &str = "main";
const EVENT_SHOT_READY: &str = "shot://ready";

/// How long the editor may take to put a new screenshot on screen.
const PRESENT_FALLBACK: Duration = Duration::from_millis(700);
/// Room left around the editor on its display, in logical units.
const SCREEN_MARGIN: f64 = 80.0;
/// Approximate height of the native title bar, in logical units.
const TITLE_BAR: f64 = 32.0;

pub fn main_window(app: &AppHandle) -> Option<WebviewWindow> {
    app.get_webview_window(MAIN)
}

pub fn show_main(app: &AppHandle) {
    let Some(window) = main_window(app) else {
        return;
    };
    #[cfg(target_os = "macos")]
    let _ = app.show();
    let _ = window.unminimize();
    if let Err(error) = window.show().and_then(|_| window.set_focus()) {
        log::warn!("cannot show the editor window: {error}");
    }
}

/// Hides the editor and gives keyboard focus back to the previous app.
pub fn hide_main(app: &AppHandle) {
    if let Some(window) = main_window(app) {
        let _ = window.hide();
    }
    yield_focus(app);
}

/// On macOS an app without visible windows stays frontmost; hiding it
/// reactivates whatever the user worked in before.
pub fn yield_focus(app: &AppHandle) {
    #[cfg(target_os = "macos")]
    let _ = app.hide();
    #[cfg(not(target_os = "macos"))]
    let _ = app;
}

/// Hides the editor before a capture. Returns whether it was visible.
pub fn hide_main_for_capture(app: &AppHandle) -> bool {
    let Some(window) = main_window(app) else {
        return false;
    };
    let visible = window.is_visible().unwrap_or(false) && !window.is_minimized().unwrap_or(false);
    if visible {
        let _ = window.hide();
    }
    visible
}

#[cfg(target_os = "linux")]
pub fn main_scale_factor(app: &AppHandle) -> f64 {
    main_window(app)
        .and_then(|window| window.scale_factor().ok())
        .filter(|scale| scale.is_finite() && *scale > 0.0)
        .unwrap_or(1.0)
}

/// Brings the editor up with a new screenshot, sized so the picture is shown
/// at its natural size and centred on the display it was taken from.
pub fn present_editor(
    app: &AppHandle,
    shot: &ShotInfo,
    target: Option<&DisplayTarget>,
) -> AppResult<()> {
    let window = main_window(app)
        .ok_or_else(|| AppError::new(ErrorCode::WindowFailed, "the editor window is missing"))?;

    if let Some(target) = target
        && let Err(error) = fit_to_display(&window, shot, target)
    {
        // Wrong placement is a nuisance, not a reason to lose the shot.
        log::warn!("cannot fit the editor to the screenshot: {error}");
    }

    // The window appears once the frontend has the new picture on screen
    // (`editor_ready`), so the previous screenshot never flashes up. If the
    // frontend does not answer, the window is shown anyway.
    let id = shot.id;
    app.state::<AppState>().lock().pending_present = Some(id);
    app.emit_to(MAIN, EVENT_SHOT_READY, shot)?;

    let app = app.clone();
    thread::spawn(move || {
        thread::sleep(PRESENT_FALLBACK);
        reveal_editor(&app, id);
    });
    Ok(())
}

/// Shows the editor for screenshot `id` unless that already happened.
pub fn reveal_editor(app: &AppHandle, id: u64) {
    let pending = {
        let state = app.state::<AppState>();
        let mut inner = state.lock();
        if inner.pending_present == Some(id) {
            inner.pending_present = None;
            true
        } else {
            false
        }
    };
    if pending {
        show_main(app);
    }
}

fn fit_to_display(
    window: &WebviewWindow,
    shot: &ShotInfo,
    target: &DisplayTarget,
) -> tauri::Result<()> {
    if window.is_maximized()? || window.is_fullscreen()? {
        return Ok(());
    }

    let scale = target.scale_factor;
    let work_x = f64::from(target.work_x) / scale;
    let work_y = f64::from(target.work_y) / scale;
    let work_width = f64::from(target.work_width) / scale;
    let work_height = f64::from(target.work_height) / scale;

    let (width, height) = geometry::editor_window_size(
        shot.width,
        shot.height,
        shot.scale_factor,
        work_width - SCREEN_MARGIN,
        work_height - SCREEN_MARGIN - TITLE_BAR,
    );
    let x = work_x + ((work_width - width) / 2.0).max(0.0);
    let y = work_y + ((work_height - height - TITLE_BAR) / 2.0).max(0.0);

    #[cfg(target_os = "windows")]
    {
        use tauri::{PhysicalPosition, PhysicalSize};
        window.set_position(PhysicalPosition::new(
            (x * scale).round() as i32,
            (y * scale).round() as i32,
        ))?;
        window.set_size(PhysicalSize::new(
            (width * scale).round() as u32,
            (height * scale).round() as u32,
        ))?;
    }
    #[cfg(not(target_os = "windows"))]
    {
        use tauri::{LogicalPosition, LogicalSize};
        window.set_size(LogicalSize::new(width, height))?;
        window.set_position(LogicalPosition::new(x, y))?;
    }
    Ok(())
}
