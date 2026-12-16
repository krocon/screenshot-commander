//! The capture flow: freeze every display, let the user drag a region on a
//! dimmed overlay, crop, and hand the result to the editor.
//!
//! The displays are captured *before* any overlay window is shown (and after
//! the editor has been hidden), so neither the overlay nor the app itself can
//! ever end up in the picture.

use std::collections::HashSet;
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant};

use image::RgbaImage;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

use crate::error::{AppError, AppResult, ErrorCode};
use crate::geometry::{self, NativeOrigin, SelectionRect};
use crate::imaging;
use crate::platform::{self, CaptureMode};
use crate::shell;
use crate::shortcut;
use crate::state::{AppState, CaptureSession, DisplayCapture, Phase, Shot};

pub const OVERLAY_PREFIX: &str = "overlay-";
const EVENT_OVERLAY_BEGIN: &str = "overlay://begin";
const EVENT_OVERLAY_END: &str = "overlay://end";
pub const EVENT_CAPTURE_ERROR: &str = "capture://error";

/// Time the window server needs to actually remove the hidden editor.
const MAIN_HIDE_SETTLE: Duration = Duration::from_millis(150);
/// Overlays normally show themselves once their image is decoded. If a
/// webview is slow or stuck, show it anyway after this long.
const OVERLAY_SHOW_FALLBACK: Duration = Duration::from_millis(1500);
/// A forgotten overlay must not lock the screen forever.
const SELECTION_TIMEOUT: Duration = Duration::from_secs(180);
const WATCH_INTERVAL: Duration = Duration::from_millis(150);

/// A monitor as the windowing layer sees it (physical pixels).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct DisplayTarget {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
    pub scale_factor: f64,
    pub work_x: i32,
    pub work_y: i32,
    pub work_width: u32,
    pub work_height: u32,
}

impl DisplayTarget {
    pub fn from_monitor(monitor: &tauri::Monitor) -> Self {
        let work = monitor.work_area();
        Self {
            x: monitor.position().x,
            y: monitor.position().y,
            width: monitor.size().width,
            height: monitor.size().height,
            scale_factor: sane_scale(monitor.scale_factor()),
            work_x: work.position.x,
            work_y: work.position.y,
            work_width: work.size.width,
            work_height: work.size.height,
        }
    }
}

fn sane_scale(scale: f64) -> f64 {
    if scale.is_finite() && scale > 0.0 {
        scale
    } else {
        1.0
    }
}

pub fn overlay_label(index: usize) -> String {
    format!("{OVERLAY_PREFIX}{index}")
}

/// Starts a capture unless one is already running. Returns immediately; the
/// work happens on a background thread so the event loop stays responsive.
pub fn request(app: &AppHandle) {
    let app = app.clone();
    thread::spawn(move || {
        if let Err(error) = prepare(&app) {
            fail(&app, error);
        }
    });
}

fn prepare(app: &AppHandle) -> AppResult<()> {
    let state = app.state::<AppState>();
    {
        let mut inner = state.lock();
        if inner.phase != Phase::Idle {
            log::debug!("capture requested while another one is running");
            return Ok(());
        }
        log::debug!("capture requested");
        inner.phase = Phase::Preparing;
        inner.main_was_visible = false;
    }

    if platform::ensure_capture_permission(app)? == platform::CapturePermission::Restarting {
        state.lock().phase = Phase::Idle;
        return Ok(());
    }
    state.lock().permission_denied = false;

    if shell::hide_main_for_capture(app) {
        state.lock().main_was_visible = true;
        thread::sleep(MAIN_HIDE_SETTLE);
    }

    match platform::capture_mode() {
        CaptureMode::Overlay => begin_overlay_selection(app),
        CaptureMode::Portal => capture_via_portal(app),
    }
}

fn capture_via_portal(app: &AppHandle) -> AppResult<()> {
    #[cfg(target_os = "linux")]
    {
        match platform::linux::portal_capture()? {
            Some(mut image) => {
                imaging::make_opaque(&mut image);
                complete(app, image, shell::main_scale_factor(app), None)
            }
            None => {
                finish_without_shot(app);
                Ok(())
            }
        }
    }
    #[cfg(not(target_os = "linux"))]
    {
        let _ = app;
        Err(AppError::new(
            ErrorCode::CaptureUnavailable,
            "portal capture only exists on Linux",
        ))
    }
}

fn begin_overlay_selection(app: &AppHandle) -> AppResult<()> {
    let started = Instant::now();
    let captures = capture_displays(app)?;
    log::info!(
        "captured {} display(s) in {:?}",
        captures.len(),
        started.elapsed()
    );

    let state = app.state::<AppState>();
    let (token, placements) = {
        let mut inner = state.lock();
        inner.counter += 1;
        let token = inner.counter;
        let displays: Vec<DisplayCapture> = captures
            .into_iter()
            .enumerate()
            .map(|(index, (target, image))| DisplayCapture {
                label: overlay_label(index),
                target,
                image: Arc::new(image),
            })
            .collect();
        let placements: Vec<(String, DisplayTarget)> = displays
            .iter()
            .map(|display| (display.label.clone(), display.target))
            .collect();
        inner.session = Some(CaptureSession {
            token,
            displays,
            shown: HashSet::new(),
            focused: None,
        });
        inner.phase = Phase::Selecting;
        (token, placements)
    };

    for (label, target) in &placements {
        let (window, created) = ensure_overlay(app, label)?;
        place_on_display(&window, target)?;
        if !created {
            // A freshly created overlay asks for its state once it has loaded.
            app.emit_to(label.as_str(), EVENT_OVERLAY_BEGIN, token)?;
        }
    }
    hide_overlays(app, |label| {
        !placements.iter().any(|(used, _)| used == label)
    });

    shortcut::grab_escape(app);
    watch_session(app, token);
    Ok(())
}

/// Captures every display and pairs it with the matching monitor of the
/// windowing layer, which is what overlay windows are positioned with.
fn capture_displays(app: &AppHandle) -> AppResult<Vec<(DisplayTarget, RgbaImage)>> {
    let unavailable = |e: xcap::XCapError| {
        AppError::new(
            ErrorCode::CaptureUnavailable,
            format!("screen capture: {e}"),
        )
    };

    let targets: Vec<DisplayTarget> = app
        .available_monitors()?
        .iter()
        .map(DisplayTarget::from_monitor)
        .collect();
    let screens = xcap::Monitor::all().map_err(unavailable)?;
    if targets.is_empty() || screens.is_empty() {
        return Err(AppError::new(ErrorCode::NoDisplay, "no display found"));
    }

    let candidates: Vec<(i32, i32, f64)> = targets
        .iter()
        .map(|target| (target.x, target.y, target.scale_factor))
        .collect();
    let mut taken = vec![false; targets.len()];
    let mut pairs = Vec::new();
    for screen in screens {
        let origin = NativeOrigin {
            x: screen.x().unwrap_or(0),
            y: screen.y().unwrap_or(0),
            scale: sane_scale(f64::from(screen.scale_factor().unwrap_or(1.0))),
        };
        if let Some(index) =
            geometry::match_display(origin, platform::native_unit(), &candidates, &taken)
        {
            taken[index] = true;
            pairs.push((targets[index], screen));
        }
    }

    let mut captures = Vec::with_capacity(pairs.len());
    let mut last_error = None;
    for (target, result) in grab_all(pairs) {
        match result {
            Ok(mut image) if image.width() > 0 && image.height() > 0 => {
                imaging::make_opaque(&mut image);
                captures.push((target, image));
            }
            Ok(_) => last_error = Some("display returned an empty image".to_owned()),
            Err(e) => last_error = Some(e.to_string()),
        }
    }
    if captures.is_empty() {
        return Err(AppError::new(
            ErrorCode::CaptureUnavailable,
            last_error.unwrap_or_else(|| "no display could be captured".to_owned()),
        ));
    }
    if let Some(error) = last_error {
        log::warn!("a display could not be captured: {error}");
    }
    Ok(captures)
}

type Grab = (DisplayTarget, xcap::XCapResult<RgbaImage>);

/// macOS display handles are plain ids, so displays are grabbed in parallel.
#[cfg(target_os = "macos")]
fn grab_all(pairs: Vec<(DisplayTarget, xcap::Monitor)>) -> Vec<Grab> {
    thread::scope(|scope| {
        let handles: Vec<_> = pairs
            .iter()
            .map(|(target, screen)| (*target, scope.spawn(move || screen.capture_image())))
            .collect();
        handles
            .into_iter()
            .map(|(target, handle)| {
                let result = handle
                    .join()
                    .unwrap_or_else(|_| Err(xcap::XCapError::new("capture thread panicked")));
                (target, result)
            })
            .collect()
    })
}

#[cfg(not(target_os = "macos"))]
fn grab_all(pairs: Vec<(DisplayTarget, xcap::Monitor)>) -> Vec<Grab> {
    pairs
        .into_iter()
        .map(|(target, screen)| (target, screen.capture_image()))
        .collect()
}

/// Creates the overlay windows ahead of time so the first capture does not
/// have to wait for a webview to start.
pub fn prewarm(app: &AppHandle) {
    if platform::capture_mode() != CaptureMode::Overlay {
        return;
    }
    let app = app.clone();
    thread::spawn(move || {
        let count = app
            .available_monitors()
            .map(|m| m.len())
            .unwrap_or(1)
            .max(1);
        for index in 0..count {
            if let Err(error) = ensure_overlay(&app, &overlay_label(index)) {
                log::warn!("cannot prepare overlay window: {error}");
            }
        }
    });
}

fn ensure_overlay(app: &AppHandle, label: &str) -> AppResult<(WebviewWindow, bool)> {
    // Prewarming and a capture may race for the same label.
    static CREATION: Mutex<()> = Mutex::new(());
    let _guard = CREATION.lock().unwrap_or_else(|e| e.into_inner());

    if let Some(window) = app.get_webview_window(label) {
        return Ok((window, false));
    }
    let window = WebviewWindowBuilder::new(app, label, WebviewUrl::App("index.html".into()))
        .title("Screenshot Commander")
        .visible(false)
        .decorations(false)
        .resizable(false)
        .maximizable(false)
        .minimizable(false)
        .skip_taskbar(true)
        .always_on_top(true)
        .shadow(false)
        .visible_on_all_workspaces(true)
        .accept_first_mouse(true)
        .build()?;

    #[cfg(target_os = "macos")]
    platform::macos::elevate_overlay(&window);

    Ok((window, true))
}

/// Makes the (still hidden) overlay cover exactly one display.
fn place_on_display(window: &WebviewWindow, target: &DisplayTarget) -> AppResult<()> {
    #[cfg(target_os = "windows")]
    {
        use tauri::{PhysicalPosition, PhysicalSize};
        // Physical pixels are the native unit on Windows. Moving the window
        // onto the monitor first makes borderless fullscreen pick that one.
        window.set_fullscreen(false)?;
        window.set_position(PhysicalPosition::new(target.x, target.y))?;
        window.set_size(PhysicalSize::new(target.width, target.height))?;
        window.set_fullscreen(true)?;
    }
    #[cfg(not(target_os = "windows"))]
    {
        use tauri::{LogicalPosition, LogicalSize};
        // macOS and GTK position windows in logical units. Converting with the
        // target display's own scale keeps mixed-DPI setups correct.
        // Size first: macOS resizes around the bottom-left corner, so resizing
        // after positioning would push the window off the top of the screen.
        let scale = target.scale_factor;
        window.set_size(LogicalSize::new(
            f64::from(target.width) / scale,
            f64::from(target.height) / scale,
        ))?;
        window.set_position(LogicalPosition::new(
            f64::from(target.x) / scale,
            f64::from(target.y) / scale,
        ))?;
        // X11 window managers only let fullscreen windows cover panels.
        #[cfg(target_os = "linux")]
        window.set_fullscreen(true)?;
    }
    if let (Ok(position), Ok(size)) = (window.outer_position(), window.outer_size()) {
        log::debug!(
            "{} placed at {},{} with {}x{} px (display {},{} {}x{})",
            window.label(),
            position.x,
            position.y,
            size.width,
            size.height,
            target.x,
            target.y,
            target.width,
            target.height
        );
    }
    Ok(())
}

fn hide_overlays(app: &AppHandle, should_hide: impl Fn(&str) -> bool) {
    for (label, window) in app.webview_windows() {
        if label.starts_with(OVERLAY_PREFIX) && should_hide(&label) {
            let _ = window.hide();
        }
    }
}

/// Token of the running selection if `label` takes part in it.
pub fn overlay_token(app: &AppHandle, label: &str) -> Option<u64> {
    let state = app.state::<AppState>();
    let inner = state.lock();
    inner
        .session
        .as_ref()
        .filter(|session| session.displays.iter().any(|d| d.label == label))
        .map(|session| session.token)
}

/// The frozen picture of the display that `label` covers, as PNG.
pub fn overlay_image(app: &AppHandle, label: &str) -> AppResult<Vec<u8>> {
    let image = {
        let state = app.state::<AppState>();
        let inner = state.lock();
        inner
            .session
            .as_ref()
            .and_then(|session| session.displays.iter().find(|d| d.label == label))
            .map(|display| display.image.clone())
    }
    .ok_or_else(|| AppError::new(ErrorCode::NoShot, format!("no capture for {label}")))?;
    imaging::encode_png(&image, None)
}

/// Called by an overlay once its picture is decoded: now it may appear.
pub fn show_overlay(app: &AppHandle, label: &str, token: u64) -> AppResult<()> {
    let take_focus = {
        let state = app.state::<AppState>();
        let mut inner = state.lock();
        if inner.phase != Phase::Selecting {
            return Ok(());
        }
        let Some(session) = inner.session.as_mut() else {
            return Ok(());
        };
        if session.token != token || !session.displays.iter().any(|d| d.label == label) {
            return Ok(());
        }
        if !session.shown.insert(label.to_owned()) {
            return Ok(());
        }
        let take_focus = session.focused.is_none();
        if take_focus {
            session.focused = Some(label.to_owned());
        }
        take_focus
    };

    let window = app
        .get_webview_window(label)
        .ok_or_else(|| AppError::new(ErrorCode::WindowFailed, format!("{label} is gone")))?;
    window.show()?;
    if take_focus {
        window.set_focus()?;
    }
    log::debug!("{label} is on screen");
    Ok(())
}

/// Background checks while a selection is open: show stuck overlays, keep
/// keyboard focus on the display under the mouse, and time out eventually.
fn watch_session(app: &AppHandle, token: u64) {
    let app = app.clone();
    thread::spawn(move || {
        let started = Instant::now();
        let mut fallback_done = false;
        loop {
            thread::sleep(WATCH_INTERVAL);
            let state = app.state::<AppState>();
            let (displays, shown, focused) = {
                let inner = state.lock();
                match inner.session.as_ref() {
                    Some(session) if session.token == token && inner.phase == Phase::Selecting => (
                        session
                            .displays
                            .iter()
                            .map(|d| (d.label.clone(), d.target))
                            .collect::<Vec<_>>(),
                        session.shown.clone(),
                        session.focused.clone(),
                    ),
                    _ => return,
                }
            };

            if started.elapsed() >= SELECTION_TIMEOUT {
                log::warn!("selection timed out");
                cancel(&app);
                return;
            }

            if !fallback_done && started.elapsed() >= OVERLAY_SHOW_FALLBACK {
                fallback_done = true;
                for (label, _) in displays.iter().filter(|(label, _)| !shown.contains(label)) {
                    log::warn!("{label} did not report ready in time, showing it anyway");
                    if let Err(error) = show_overlay(&app, label, token) {
                        log::warn!("cannot show {label}: {error}");
                    }
                }
            }

            if displays.len() > 1
                && let Some(label) = display_under_cursor(&app, &displays)
                && shown.contains(&label)
                && focused.as_deref() != Some(label.as_str())
                && let Some(window) = app.get_webview_window(&label)
            {
                let _ = window.set_focus();
                if let Some(session) = state.lock().session.as_mut()
                    && session.token == token
                {
                    session.focused = Some(label);
                }
            }
        }
    });
}

fn display_under_cursor(app: &AppHandle, displays: &[(String, DisplayTarget)]) -> Option<String> {
    let cursor = app.cursor_position().ok()?;
    let monitor = app.monitor_from_point(cursor.x, cursor.y).ok()??;
    let position = monitor.position();
    displays
        .iter()
        .find(|(_, target)| target.x == position.x && target.y == position.y)
        .map(|(label, _)| label.clone())
}

/// The user released the mouse: crop the frozen picture and open the editor.
/// A selection that is too small is reported back and the overlay stays open.
pub fn finish_selection(
    app: &AppHandle,
    label: &str,
    token: u64,
    selection: SelectionRect,
) -> AppResult<()> {
    let (image, target) = {
        let state = app.state::<AppState>();
        let inner = state.lock();
        inner
            .session
            .as_ref()
            .filter(|session| session.token == token && inner.phase == Phase::Selecting)
            .and_then(|session| session.displays.iter().find(|d| d.label == label))
            .map(|display| (display.image.clone(), display.target))
    }
    .ok_or_else(|| AppError::new(ErrorCode::NoShot, "the selection is no longer active"))?;

    let rect = geometry::resolve_selection(selection, image.width(), image.height())?;
    log::debug!("{label} selected {rect:?}");
    let cropped = imaging::crop(&image, rect);
    drop(image);
    complete(app, cropped, target.scale_factor, Some(target))
}

fn complete(
    app: &AppHandle,
    image: RgbaImage,
    scale_factor: f64,
    target: Option<DisplayTarget>,
) -> AppResult<()> {
    let png = imaging::encode_png(&image, imaging::pixels_per_meter(scale_factor))?;
    let shot = {
        let state = app.state::<AppState>();
        let mut inner = state.lock();
        inner.counter += 1;
        let shot = Arc::new(Shot {
            id: inner.counter,
            image,
            png,
            scale_factor,
        });
        inner.shot = Some(shot.clone());
        shot
    };
    end_session(app);
    shell::present_editor(app, &shot.info(), target.as_ref())
}

/// Leaves selection mode: overlays disappear and their pictures are freed.
fn end_session(app: &AppHandle) {
    {
        let state = app.state::<AppState>();
        let mut inner = state.lock();
        inner.phase = Phase::Idle;
        inner.session = None;
    }
    shortcut::release_escape(app);
    for (label, window) in app.webview_windows() {
        if label.starts_with(OVERLAY_PREFIX) {
            let _ = window.hide();
            let _ = app.emit_to(label.as_str(), EVENT_OVERLAY_END, ());
        }
    }
}

fn finish_without_shot(app: &AppHandle) {
    let restore_main = app.state::<AppState>().lock().main_was_visible;
    end_session(app);
    if restore_main {
        shell::show_main(app);
    } else {
        shell::yield_focus(app);
    }
}

/// Aborts a running selection (Escape, right click, timeout). No editor is
/// opened; a previously visible editor comes back as it was.
pub fn cancel(app: &AppHandle) {
    if app.state::<AppState>().lock().phase != Phase::Selecting {
        return;
    }
    log::debug!("selection cancelled");
    finish_without_shot(app);
}

/// Ends the capture because of an error and tells the user in the editor.
pub fn fail(app: &AppHandle, error: AppError) {
    end_session(app);
    {
        let state = app.state::<AppState>();
        let mut inner = state.lock();
        inner.permission_denied = error.code == ErrorCode::PermissionDenied;
        inner.pending_error = Some(error.clone());
    }
    shell::show_main(app);
    let _ = app.emit_to(shell::MAIN, EVENT_CAPTURE_ERROR, &error);
}
