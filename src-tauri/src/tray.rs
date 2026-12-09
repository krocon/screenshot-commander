//! Tray / menu bar icon. The app keeps running there while the editor
//! window is closed, so the global shortcut stays available.

use tauri::AppHandle;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::TrayIconBuilder;

use crate::{capture, i18n, shell};

const ID_CAPTURE: &str = "capture";
const ID_SHOW: &str = "show";
const ID_QUIT: &str = "quit";

const TRAY_ID: &str = "main";

fn build_menu(app: &AppHandle, language: &str) -> tauri::Result<Menu<tauri::Wry>> {
    let strings = i18n::strings(language);
    let capture_item =
        MenuItem::with_id(app, ID_CAPTURE, strings.tray_capture, true, None::<&str>)?;
    let show_item = MenuItem::with_id(app, ID_SHOW, strings.tray_show, true, None::<&str>)?;
    let quit_item = MenuItem::with_id(app, ID_QUIT, strings.tray_quit, true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    Menu::with_items(app, &[&capture_item, &show_item, &separator, &quit_item])
}

/// Rebuilds the tray menu after the language setting changed.
pub fn set_language(app: &AppHandle, language: &str) {
    let Some(tray) = app.tray_by_id(TRAY_ID) else {
        return;
    };
    match build_menu(app, language) {
        Ok(menu) => {
            if let Err(error) = tray.set_menu(Some(menu)) {
                log::warn!("cannot update the tray menu: {error}");
            }
        }
        Err(error) => log::warn!("cannot build the tray menu: {error}"),
    }
}

pub fn create(app: &AppHandle, language: &str) -> tauri::Result<()> {
    let menu = build_menu(app, language)?;

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .tooltip("Screenshot Commander")
        .menu(&menu)
        .show_menu_on_left_click(true)
        .on_menu_event(|app, event| match event.id().as_ref() {
            ID_CAPTURE => capture::request(app),
            ID_SHOW => shell::show_main(app),
            ID_QUIT => app.exit(0),
            _ => {}
        });

    #[cfg(target_os = "macos")]
    {
        // Monochrome glyph that follows the menu bar's light/dark appearance.
        builder = builder.icon_templated(tauri::include_image!("icons/tray-template.png"));
    }
    #[cfg(not(target_os = "macos"))]
    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    builder.build(app)?;
    Ok(())
}
