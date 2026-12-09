//! Linux specifics: session detection and region capture through the XDG
//! desktop portal, which is the supported way under Wayland.

use ashpd::desktop::ResponseError;
use ashpd::desktop::screenshot::Screenshot;
use image::{ImageFormat, RgbaImage};

use crate::error::{AppError, AppResult, ErrorCode};

pub fn is_wayland() -> bool {
    let session = std::env::var("XDG_SESSION_TYPE").unwrap_or_default();
    let display = std::env::var("WAYLAND_DISPLAY").unwrap_or_default();
    session.eq_ignore_ascii_case("wayland") || !display.is_empty()
}

/// Asks the desktop (GNOME Shell, KDE, wlroots portal …) to let the user pick
/// a screen region. Returns `None` when the user cancels.
///
/// Must not be called from an async runtime thread: it blocks until the
/// user has finished the selection.
pub fn portal_capture() -> AppResult<Option<RgbaImage>> {
    let portal_error = |detail: String| AppError::new(ErrorCode::PortalUnavailable, detail);

    let response = tauri::async_runtime::block_on(async {
        Screenshot::request()
            .interactive(true)
            .modal(true)
            .send()
            .await?
            .response()
    });

    let screenshot = match response {
        Ok(screenshot) => screenshot,
        Err(ashpd::Error::Response(ResponseError::Cancelled)) => return Ok(None),
        Err(e) => return Err(portal_error(format!("screenshot portal failed: {e}"))),
    };

    let path = tauri::Url::parse(screenshot.uri().as_str())
        .ok()
        .and_then(|url| url.to_file_path().ok())
        .ok_or_else(|| portal_error("portal returned an unusable file URI".to_owned()))?;

    let bytes = std::fs::read(&path)
        .map_err(|e| portal_error(format!("cannot read {}: {e}", path.display())));
    // The portal stores the file in the user's Pictures folder; the editor
    // owns the image from here on.
    let _ = std::fs::remove_file(&path);

    let image = image::load_from_memory_with_format(&bytes?, ImageFormat::Png)
        .map_err(|e| portal_error(format!("portal screenshot is not a PNG: {e}")))?
        .into_rgba8();
    Ok(Some(image))
}
