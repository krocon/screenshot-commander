//! The commands the frontend may call. They stay thin: argument handling and
//! error mapping here, the actual work in the other modules.

use std::path::PathBuf;
use std::sync::Arc;

use image::RgbaImage;
use serde::Serialize;
use tauri::ipc::{InvokeBody, Request, Response};
use tauri::{AppHandle, Manager, State, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

use crate::error::{AppError, AppResult, ErrorCode};
use crate::geometry::SelectionRect;
use crate::platform::{self, Capabilities};
use crate::settings::{self, Settings};
use crate::shortcut::{self, ShortcutStatus};
use crate::state::{AppState, Shot, ShotInfo};
use crate::{capture, i18n, imaging, shell};

const HEADER_SHOT_ID: &str = "x-shot-id";
const HEADER_FILE_NAME: &str = "x-file-name";

/// Everything the editor needs to start.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Bootstrap {
    settings: Settings,
    shortcut: ShortcutStatus,
    capabilities: Capabilities,
    shot: Option<ShotInfo>,
    /// An error from before the frontend was listening.
    pending_error: Option<AppError>,
    language: &'static str,
}

#[tauri::command]
pub fn get_bootstrap(state: State<'_, AppState>) -> Bootstrap {
    let mut inner = state.lock();
    Bootstrap {
        settings: inner.settings.clone(),
        shortcut: inner.shortcut.clone(),
        capabilities: platform::capabilities(),
        shot: inner.shot.as_ref().map(|shot| shot.info()),
        pending_error: inner.pending_error.take(),
        language: i18n::resolve(&inner.settings.language),
    }
}

/// The editor UI has rendered; the window may be shown without a white flash.
#[tauri::command]
pub fn app_ready(app: AppHandle, state: State<'_, AppState>) {
    log::debug!("editor frontend is ready");
    let show = {
        let mut inner = state.lock();
        let first = !inner.main_ready;
        inner.main_ready = true;
        first && !inner.start_hidden
    };
    if show {
        shell::show_main(&app);
    }
}

/// The editor shows screenshot `id` now; its window may appear.
#[tauri::command]
pub fn editor_ready(app: AppHandle, id: u64) {
    log::debug!("editor shows screenshot {id}");
    shell::reveal_editor(&app, id);
}

#[tauri::command]
pub fn start_capture(app: AppHandle) {
    capture::request(&app);
}

fn current_shot(state: &AppState, id: u64) -> AppResult<Arc<Shot>> {
    state
        .lock()
        .shot
        .clone()
        .filter(|shot| shot.id == id)
        .ok_or_else(|| AppError::new(ErrorCode::NoShot, format!("screenshot {id} is gone")))
}

/// The untouched screenshot as PNG bytes.
#[tauri::command]
pub fn get_shot_image(state: State<'_, AppState>, id: u64) -> AppResult<Response> {
    Ok(Response::new(current_shot(&state, id)?.png.clone()))
}

/// Reads an export request: the shot id travels in a header, the annotation
/// layer (a transparent PNG, or nothing) as the raw request body.
fn export_request(state: &AppState, request: &Request<'_>) -> AppResult<(Arc<Shot>, Vec<u8>)> {
    let id = request
        .headers()
        .get(HEADER_SHOT_ID)
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.parse::<u64>().ok())
        .ok_or_else(|| AppError::new(ErrorCode::Internal, "export without a screenshot id"))?;
    let overlay = layer_bytes(request.body())?;
    Ok((current_shot(state, id)?, overlay))
}

/// The annotation layer normally arrives as raw bytes. If the webview has to
/// fall back to message passing, the same bytes arrive as a JSON array – they
/// must not be mistaken for "no annotations".
fn layer_bytes(body: &InvokeBody) -> AppResult<Vec<u8>> {
    let malformed = || AppError::new(ErrorCode::RenderFailed, "malformed annotation layer");
    match body {
        InvokeBody::Raw(bytes) => Ok(bytes.clone()),
        InvokeBody::Json(serde_json::Value::Null) => Ok(Vec::new()),
        InvokeBody::Json(serde_json::Value::Array(items)) => items
            .iter()
            .map(|item| item.as_u64().and_then(|byte| u8::try_from(byte).ok()))
            .collect::<Option<Vec<u8>>>()
            .ok_or_else(malformed),
        InvokeBody::Json(_) => Err(malformed()),
    }
}

/// Screenshot plus annotation layer as (pixels, PNG). Without annotations
/// the original PNG is reused and no pixels are copied.
fn render_export(shot: &Shot, overlay: &[u8]) -> AppResult<(Option<RgbaImage>, Vec<u8>)> {
    if overlay.is_empty() {
        return Ok((None, shot.png.clone()));
    }
    let image = imaging::composite(&shot.image, overlay)?;
    let png = imaging::encode_png(&image, imaging::pixels_per_meter(shot.scale_factor))?;
    Ok((Some(image), png))
}

/// Puts the finished picture on the system clipboard as image data.
#[tauri::command]
pub async fn copy_to_clipboard(
    app: AppHandle,
    state: State<'_, AppState>,
    request: Request<'_>,
) -> AppResult<()> {
    let started = std::time::Instant::now();
    let (shot, overlay) = export_request(&state, &request)?;
    let (image, png) = render_export(&shot, &overlay)?;
    let size = png.len();
    state
        .clipboard
        .write_image(&app, image.as_ref().unwrap_or(&shot.image), png)?;
    log::info!(
        "copied screenshot {} to the clipboard: {}x{} px, {} kB PNG, {} annotation layer, {:?}",
        shot.id,
        shot.image.width(),
        shot.image.height(),
        size / 1024,
        if overlay.is_empty() { "no" } else { "with" },
        started.elapsed()
    );
    Ok(())
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveOutcome {
    saved: bool,
    path: Option<String>,
}

/// Keeps a suggested file name harmless: no path parts, PNG extension.
fn sanitize_file_name(suggested: Option<&str>) -> String {
    let cleaned: String = suggested
        .unwrap_or_default()
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(c, ' ' | '.' | '-' | '_'))
        .collect();
    let stem = cleaned
        .trim()
        .trim_matches('.')
        .trim_end_matches(".png")
        .trim_end_matches(".PNG")
        .trim();
    let stem = if stem.is_empty() { "Screenshot" } else { stem };
    format!("{stem}.png")
}

fn save_directory(app: &AppHandle, settings: &Settings) -> Option<PathBuf> {
    settings
        .save_directory
        .as_ref()
        .map(PathBuf::from)
        .filter(|dir| dir.is_dir())
        .or_else(|| app.path().picture_dir().ok().filter(|dir| dir.is_dir()))
        .or_else(|| app.path().desktop_dir().ok().filter(|dir| dir.is_dir()))
}

/// Asks where to save and writes the finished picture as PNG.
#[tauri::command]
pub async fn save_png(
    app: AppHandle,
    state: State<'_, AppState>,
    request: Request<'_>,
) -> AppResult<SaveOutcome> {
    let (shot, overlay) = export_request(&state, &request)?;
    let file_name = sanitize_file_name(
        request
            .headers()
            .get(HEADER_FILE_NAME)
            .and_then(|value| value.to_str().ok()),
    );
    let (_, png) = render_export(&shot, &overlay)?;

    let settings = state.lock().settings.clone();
    let strings = i18n::strings(i18n::resolve(&settings.language));
    let mut dialog = app
        .dialog()
        .file()
        .set_title(strings.save_title)
        .add_filter(strings.png_filter, &["png"])
        .set_file_name(file_name);
    if let Some(directory) = save_directory(&app, &settings) {
        dialog = dialog.set_directory(directory);
    }
    if let Some(window) = shell::main_window(&app) {
        dialog = dialog.set_parent(&window);
    }

    let Some(chosen) = dialog.blocking_save_file() else {
        return Ok(SaveOutcome {
            saved: false,
            path: None,
        });
    };
    let mut path = chosen
        .into_path()
        .map_err(|e| AppError::new(ErrorCode::SaveFailed, e.to_string()))?;
    if !path
        .extension()
        .is_some_and(|ext| ext.eq_ignore_ascii_case("png"))
    {
        path.as_mut_os_string().push(".png");
    }

    std::fs::write(&path, &png)
        .map_err(|e| AppError::new(ErrorCode::SaveFailed, format!("{}: {e}", path.display())))?;
    log::info!("saved screenshot {} as {}", shot.id, path.display());
    Ok(SaveOutcome {
        saved: true,
        path: Some(path.display().to_string()),
    })
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SettingsOutcome {
    settings: Settings,
    shortcut: ShortcutStatus,
    /// The language in use now (the setting, or the system's for `auto`).
    language: &'static str,
}

/// Applies and stores new settings. A shortcut that cannot be registered is
/// rejected and everything stays as it was.
#[tauri::command]
pub fn update_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    settings: Settings,
) -> AppResult<SettingsOutcome> {
    let settings = settings.sanitized(&shortcut::default_accelerator(&app));
    let (previous, paused, previous_language) = {
        let inner = state.lock();
        (
            inner.shortcut.clone(),
            inner.shortcut_paused,
            i18n::resolve(&inner.settings.language),
        )
    };

    let status = if settings.shortcut == previous.accelerator {
        previous
    } else if paused {
        // The recorder released the old shortcut; it is re-armed on resume.
        shortcut::parse(&settings.shortcut)?;
        ShortcutStatus {
            accelerator: settings.shortcut.clone(),
            supported: previous.supported,
            registered: previous.supported,
            ..ShortcutStatus::default()
        }
    } else {
        shortcut::switch(&app, &previous, &settings.shortcut)?
    };

    settings::save(&app, &settings)?;
    let language = i18n::resolve(&settings.language);
    {
        let mut inner = state.lock();
        inner.settings = settings.clone();
        inner.shortcut = status.clone();
    }
    if language != previous_language {
        crate::tray::set_language(&app, language);
    }
    Ok(SettingsOutcome {
        settings,
        shortcut: status,
        language,
    })
}

/// Releases (or re-arms) the capture shortcut while the settings UI records
/// a new key combination. Returns the resulting status.
#[tauri::command]
pub fn set_shortcut_paused(
    app: AppHandle,
    state: State<'_, AppState>,
    paused: bool,
) -> ShortcutStatus {
    if paused {
        shortcut::set_paused(&app, true);
        return state.lock().shortcut.clone();
    }

    let accelerator = {
        let mut inner = state.lock();
        if !inner.shortcut_paused {
            return inner.shortcut.clone();
        }
        inner.shortcut_paused = false;
        inner.shortcut.accelerator.clone()
    };
    let status = shortcut::activate(&app, &accelerator);
    state.lock().shortcut = status.clone();
    status
}

/// Lets the user pick the default folder for saved screenshots.
#[tauri::command]
pub async fn pick_save_directory(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<Option<String>, AppError> {
    let language = i18n::resolve(&state.lock().settings.language);
    let mut dialog = app
        .dialog()
        .file()
        .set_title(i18n::strings(language).folder_title)
        .set_can_create_directories(true);
    if let Some(window) = shell::main_window(&app) {
        dialog = dialog.set_parent(&window);
    }
    Ok(dialog
        .blocking_pick_folder()
        .and_then(|folder| folder.into_path().ok())
        .map(|path| path.display().to_string()))
}

#[tauri::command]
pub fn open_privacy_settings() -> AppResult<()> {
    platform::open_privacy_settings()
}

#[tauri::command]
pub fn get_capabilities() -> Capabilities {
    platform::capabilities()
}

#[tauri::command]
pub fn hide_editor(app: AppHandle) {
    shell::hide_main(&app);
}

// --- Selection overlay ------------------------------------------------------

#[tauri::command]
pub fn overlay_state(app: AppHandle, window: WebviewWindow) -> Option<u64> {
    let token = capture::overlay_token(&app, window.label());
    log::debug!("{} asks for its state: {token:?}", window.label());
    token
}

#[tauri::command]
pub async fn overlay_image(app: AppHandle, window: WebviewWindow) -> AppResult<Response> {
    let started = std::time::Instant::now();
    let png = capture::overlay_image(&app, window.label())?;
    log::debug!(
        "{} fetched its picture ({} kB, encoded in {:?})",
        window.label(),
        png.len() / 1024,
        started.elapsed()
    );
    Ok(Response::new(png))
}

#[tauri::command]
pub fn overlay_ready(app: AppHandle, window: WebviewWindow, token: u64) -> AppResult<()> {
    log::debug!("{} is ready for selection {token}", window.label());
    capture::show_overlay(&app, window.label(), token)
}

#[tauri::command]
pub async fn overlay_finish(
    app: AppHandle,
    window: WebviewWindow,
    token: u64,
    selection: SelectionRect,
) -> AppResult<()> {
    match capture::finish_selection(&app, window.label(), token, selection) {
        // The overlay stays open so the user can simply drag again.
        Err(error) if error.code == ErrorCode::SelectionTooSmall => Err(error),
        Err(error) => {
            capture::fail(&app, error.clone());
            Err(error)
        }
        Ok(()) => Ok(()),
    }
}

#[tauri::command]
pub fn overlay_cancel(app: AppHandle) {
    capture::cancel(&app);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn annotation_layer_is_read_from_raw_and_fallback_bodies() {
        use serde_json::json;

        assert_eq!(
            layer_bytes(&InvokeBody::Raw(vec![137, 80, 78])).unwrap(),
            [137, 80, 78]
        );
        assert_eq!(
            layer_bytes(&InvokeBody::Raw(Vec::new())).unwrap(),
            Vec::<u8>::new()
        );
        assert_eq!(
            layer_bytes(&InvokeBody::Json(json!([137, 80, 78]))).unwrap(),
            [137, 80, 78]
        );
        assert_eq!(
            layer_bytes(&InvokeBody::Json(json!(null))).unwrap(),
            Vec::<u8>::new()
        );
        for body in [
            json!([1, 256]),
            json!([1, -1]),
            json!({"a": 1}),
            json!("png"),
        ] {
            let error = layer_bytes(&InvokeBody::Json(body)).unwrap_err();
            assert_eq!(error.code, ErrorCode::RenderFailed);
        }
    }

    fn test_shot() -> Shot {
        let image = RgbaImage::from_pixel(6, 4, image::Rgba([10, 20, 30, 255]));
        let png = imaging::encode_png(&image, None).unwrap();
        Shot {
            id: 1,
            image,
            png,
            scale_factor: 2.0,
        }
    }

    fn png_of(image: &RgbaImage) -> Vec<u8> {
        let mut bytes = Vec::new();
        image
            .write_with_encoder(image::codecs::png::PngEncoder::new(&mut bytes))
            .unwrap();
        bytes
    }

    #[test]
    fn export_without_annotations_is_the_original_png() {
        let shot = test_shot();
        let (pixels, png) = render_export(&shot, &[]).unwrap();
        assert!(pixels.is_none());
        assert_eq!(png, shot.png);
    }

    #[test]
    fn export_with_annotations_keeps_size_and_untouched_pixels() {
        let shot = test_shot();
        let mut layer = RgbaImage::new(6, 4);
        layer.put_pixel(2, 1, image::Rgba([240, 68, 56, 255]));

        let (pixels, png) = render_export(&shot, &png_of(&layer)).unwrap();
        let pixels = pixels.expect("composited pixels");
        assert_eq!(pixels.dimensions(), shot.image.dimensions());
        assert_eq!(pixels.get_pixel(2, 1).0, [240, 68, 56, 255]);
        assert_eq!(pixels.get_pixel(0, 0), shot.image.get_pixel(0, 0));

        let decoded = image::load_from_memory(&png).unwrap().into_rgba8();
        assert_eq!(decoded, pixels);
    }

    #[test]
    fn export_rejects_a_layer_of_the_wrong_size() {
        let shot = test_shot();
        let error = render_export(&shot, &png_of(&RgbaImage::new(12, 8))).unwrap_err();
        assert_eq!(error.code, ErrorCode::RenderFailed);
    }

    #[test]
    fn file_names_are_made_safe() {
        assert_eq!(
            sanitize_file_name(Some("Screenshot 2026-12-09 at 19.42.10.png")),
            "Screenshot 2026-12-09 at 19.42.10.png"
        );
        assert_eq!(
            sanitize_file_name(Some("../../etc/passwd")),
            "etcpasswd.png"
        );
        assert_eq!(sanitize_file_name(Some("shot")), "shot.png");
        assert_eq!(sanitize_file_name(Some("   ")), "Screenshot.png");
        assert_eq!(sanitize_file_name(None), "Screenshot.png");
        assert_eq!(sanitize_file_name(Some("a/b\\c:d.PNG")), "abcd.png");
    }
}
