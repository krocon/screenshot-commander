//! Writes real image data to the system clipboard.
//!
//! * macOS – PNG bytes as `public.png` on the general pasteboard.
//! * Windows – `PNG` plus `CF_DIBV5` (via arboard).
//! * Linux – `image/png` on X11, or through the data-control protocol on
//!   Wayland compositors that offer it (via arboard). The clipboard owner
//!   has to stay alive there, so the handle is kept for the app's lifetime.

use image::RgbaImage;
use tauri::AppHandle;

use crate::error::{AppError, AppResult, ErrorCode};

#[derive(Default)]
pub struct Clipboard {
    #[cfg(not(target_os = "macos"))]
    handle: std::sync::Mutex<Option<arboard::Clipboard>>,
}

impl Clipboard {
    /// `image` and `png` are the same picture; each platform uses the
    /// representation its clipboard wants.
    pub fn write_image(&self, app: &AppHandle, image: &RgbaImage, png: Vec<u8>) -> AppResult<()> {
        #[cfg(target_os = "macos")]
        {
            let _ = image;
            self.write_png_macos(app, png)
        }
        #[cfg(not(target_os = "macos"))]
        {
            let _ = (app, png);
            self.write_pixels(image)
        }
    }

    #[cfg(target_os = "macos")]
    fn write_png_macos(&self, app: &AppHandle, png: Vec<u8>) -> AppResult<()> {
        use std::sync::mpsc;
        use std::time::Duration;

        let unavailable = |detail: String| AppError::new(ErrorCode::ClipboardUnavailable, detail);

        // AppKit wants pasteboard access on the main thread.
        let (sender, receiver) = mpsc::channel();
        app.run_on_main_thread(move || {
            let _ = sender.send(crate::platform::macos::write_png_to_pasteboard(&png));
        })
        .map_err(|e| unavailable(e.to_string()))?;

        receiver
            .recv_timeout(Duration::from_secs(5))
            .map_err(|e| unavailable(format!("pasteboard did not answer: {e}")))?
            .map_err(unavailable)
    }

    #[cfg(not(target_os = "macos"))]
    fn write_pixels(&self, image: &RgbaImage) -> AppResult<()> {
        use std::borrow::Cow;

        let unavailable =
            |e: arboard::Error| AppError::new(ErrorCode::ClipboardUnavailable, e.to_string());

        let mut handle = self.handle.lock().unwrap_or_else(|e| e.into_inner());
        if handle.is_none() {
            *handle = Some(arboard::Clipboard::new().map_err(unavailable)?);
        }
        let Some(clipboard) = handle.as_mut() else {
            return Err(AppError::new(
                ErrorCode::ClipboardUnavailable,
                "no clipboard",
            ));
        };

        let data = arboard::ImageData {
            width: image.width() as usize,
            height: image.height() as usize,
            bytes: Cow::Borrowed(image.as_raw()),
        };
        if let Err(error) = clipboard.set_image(data) {
            // Start from a fresh connection next time.
            *handle = None;
            return Err(unavailable(error));
        }
        Ok(())
    }
}
