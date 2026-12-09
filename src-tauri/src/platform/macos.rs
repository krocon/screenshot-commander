//! macOS specifics: screen recording permission, overlay window level,
//! PNG pasteboard and detection of the system screenshot shortcuts.

use std::path::Path;
use std::process::Command;

use objc2::rc::autoreleasepool;
use objc2::runtime::AnyObject;
use objc2::{class, msg_send};
use objc2_foundation::{NSData, NSString};
use tauri::WebviewWindow;
use tauri_plugin_global_shortcut::{Code, Modifiers, Shortcut};

use crate::error::{AppError, AppResult, ErrorCode};

#[link(name = "CoreGraphics", kind = "framework")]
unsafe extern "C" {
    fn CGPreflightScreenCaptureAccess() -> bool;
    fn CGRequestScreenCaptureAccess() -> bool;
}

pub fn screen_capture_allowed() -> bool {
    // SAFETY: plain C function without arguments, callable from any thread.
    unsafe { CGPreflightScreenCaptureAccess() }
}

pub fn ensure_screen_capture() -> AppResult<()> {
    if screen_capture_allowed() {
        return Ok(());
    }
    // Shows the system prompt the first time and registers the app in
    // System Settings › Privacy & Security › Screen Recording. Without the
    // permission the OS silently returns only the desktop wallpaper.
    // SAFETY: see above.
    if unsafe { CGRequestScreenCaptureAccess() } {
        return Ok(());
    }
    Err(AppError::new(
        ErrorCode::PermissionDenied,
        "screen recording is not allowed for this app",
    ))
}

pub fn open_screen_capture_settings() -> AppResult<()> {
    // Fixed arguments only; nothing user-controlled reaches the command line.
    Command::new("/usr/bin/open")
        .arg("x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture")
        .spawn()
        .map(|_| ())
        .map_err(|e| AppError::new(ErrorCode::Internal, format!("cannot open settings: {e}")))
}

/// `NSScreenSaverWindowLevel`: above the menu bar and the Dock, so the frozen
/// screenshot covers the whole display.
const OVERLAY_WINDOW_LEVEL: isize = 1000;
/// canJoinAllSpaces | stationary | ignoresCycle | fullScreenAuxiliary
const OVERLAY_COLLECTION_BEHAVIOR: usize = (1 << 0) | (1 << 4) | (1 << 6) | (1 << 8);

/// Lifts an overlay window above menu bar and Dock and makes it appear on
/// every Space, including over full-screen apps.
pub fn elevate_overlay(window: &WebviewWindow) {
    let target = window.clone();
    let result = window.run_on_main_thread(move || match target.ns_window() {
        Ok(ns_window) if !ns_window.is_null() => {
            let ns_window = ns_window.cast::<AnyObject>();
            // SAFETY: `ns_window` is the live NSWindow of this Tauri window
            // and we are on the main thread, as AppKit requires.
            unsafe {
                let _: () = msg_send![ns_window, setLevel: OVERLAY_WINDOW_LEVEL];
                let _: () =
                    msg_send![ns_window, setCollectionBehavior: OVERLAY_COLLECTION_BEHAVIOR];
                let _: () = msg_send![ns_window, setHasShadow: false];
            }
        }
        Ok(_) => log::warn!("overlay has no native window"),
        Err(e) => log::warn!("cannot access native overlay window: {e}"),
    });
    if let Err(e) = result {
        log::warn!("cannot elevate overlay window: {e}");
    }
}

/// Puts PNG data on the general pasteboard as `public.png`. macOS converts it
/// on demand for apps that ask for TIFF or other image types.
pub fn write_png_to_pasteboard(png: &[u8]) -> Result<(), String> {
    autoreleasepool(|_| {
        // SAFETY: class method without arguments; AppKit is loaded.
        let pasteboard: *mut AnyObject =
            unsafe { msg_send![class!(NSPasteboard), generalPasteboard] };
        write_png(pasteboard, png)
    })
}

fn write_png(pasteboard: *mut AnyObject, png: &[u8]) -> Result<(), String> {
    if pasteboard.is_null() {
        return Err("the pasteboard is unavailable".to_owned());
    }
    let data = NSData::with_bytes(png);
    let png_type = NSString::from_str(PASTEBOARD_TYPE_PNG);
    // SAFETY: `pasteboard` is a live NSPasteboard, the arguments are valid
    // retained objects and the selectors' signatures match.
    unsafe {
        let _: isize = msg_send![pasteboard, clearContents];
        let written: bool = msg_send![pasteboard, setData: &*data, forType: &*png_type];
        if written {
            Ok(())
        } else {
            Err("the pasteboard rejected the PNG data".to_owned())
        }
    }
}

const PASTEBOARD_TYPE_PNG: &str = "public.png";

// --- System screenshot shortcuts -------------------------------------------

const MOD_SHIFT: i64 = 1 << 17;
const MOD_CONTROL: i64 = 1 << 18;
const MOD_OPTION: i64 = 1 << 19;
const MOD_COMMAND: i64 = 1 << 20;

/// macOS "symbolic hotkeys" for screenshots with their factory bindings as
/// (id, virtual key code, modifier mask).
const SCREENSHOT_HOTKEYS: [(&str, i64, i64); 5] = [
    ("28", 20, MOD_COMMAND | MOD_SHIFT), // ⌘⇧3 screen to file
    ("29", 20, MOD_COMMAND | MOD_SHIFT | MOD_CONTROL), // ⌃⌘⇧3 screen to clipboard
    ("30", 21, MOD_COMMAND | MOD_SHIFT), // ⌘⇧4 area to file
    ("31", 21, MOD_COMMAND | MOD_SHIFT | MOD_CONTROL), // ⌃⌘⇧4 area to clipboard
    ("184", 23, MOD_COMMAND | MOD_SHIFT), // ⌘⇧5 screenshot toolbar
];

fn key_code(code: Code) -> Option<i64> {
    Some(match code {
        Code::Digit1 => 18,
        Code::Digit2 => 19,
        Code::Digit3 => 20,
        Code::Digit4 => 21,
        Code::Digit5 => 23,
        Code::Digit6 => 22,
        Code::Digit7 => 26,
        Code::Digit8 => 28,
        Code::Digit9 => 25,
        Code::Digit0 => 29,
        _ => return None,
    })
}

fn modifier_mask(mods: Modifiers) -> i64 {
    let mut mask = 0;
    if mods.contains(Modifiers::SHIFT) {
        mask |= MOD_SHIFT;
    }
    if mods.contains(Modifiers::CONTROL) {
        mask |= MOD_CONTROL;
    }
    if mods.contains(Modifiers::ALT) {
        mask |= MOD_OPTION;
    }
    if mods.intersects(Modifiers::SUPER | Modifiers::META) {
        mask |= MOD_COMMAND;
    }
    mask
}

/// Active screenshot bindings as (key code, modifier mask). Entries missing
/// from the preferences are enabled with their factory binding.
fn active_screenshot_bindings(preferences: Option<&plist::Value>) -> Vec<(i64, i64)> {
    let hotkeys = preferences
        .and_then(plist::Value::as_dictionary)
        .and_then(|root| root.get("AppleSymbolicHotKeys"))
        .and_then(plist::Value::as_dictionary);

    SCREENSHOT_HOTKEYS
        .iter()
        .filter_map(|&(id, default_key, default_mods)| {
            let Some(entry) = hotkeys
                .and_then(|all| all.get(id))
                .and_then(plist::Value::as_dictionary)
            else {
                return Some((default_key, default_mods));
            };

            let enabled = match entry.get("enabled") {
                Some(plist::Value::Boolean(flag)) => *flag,
                Some(value) => value.as_signed_integer().is_none_or(|n| n != 0),
                None => true,
            };
            if !enabled {
                return None;
            }

            let parameters = entry
                .get("value")
                .and_then(plist::Value::as_dictionary)
                .and_then(|value| value.get("parameters"))
                .and_then(plist::Value::as_array);
            let number = |index: usize| {
                parameters
                    .and_then(|list| list.get(index))
                    .and_then(plist::Value::as_signed_integer)
            };
            Some((
                number(1).unwrap_or(default_key),
                number(2).unwrap_or(default_mods),
            ))
        })
        .collect()
}

fn conflicts_with(shortcut: &Shortcut, bindings: &[(i64, i64)]) -> bool {
    let Some(key) = key_code(shortcut.key) else {
        return false;
    };
    let relevant = MOD_SHIFT | MOD_CONTROL | MOD_OPTION | MOD_COMMAND;
    let mods = modifier_mask(shortcut.mods);
    bindings
        .iter()
        .any(|&(bound_key, bound_mods)| bound_key == key && bound_mods & relevant == mods)
}

/// Whether macOS itself reacts to this key combination with one of its
/// screenshot functions. In that case the system wins and the app never sees
/// the key press until the user disables the system shortcut.
pub fn system_screenshot_conflict(shortcut: &Shortcut, home: Option<&Path>) -> bool {
    let preferences = home
        .map(|home| home.join("Library/Preferences/com.apple.symbolichotkeys.plist"))
        .and_then(|path| plist::Value::from_file(path).ok());
    conflicts_with(shortcut, &active_screenshot_bindings(preferences.as_ref()))
}

#[cfg(test)]
mod tests {
    use super::*;
    use objc2::rc::Retained;

    /// Uses a private pasteboard, so the user's clipboard stays untouched.
    #[test]
    fn png_is_written_to_a_pasteboard_unchanged() {
        let image = image::RgbaImage::from_pixel(8, 6, image::Rgba([240, 68, 56, 255]));
        let png = crate::imaging::encode_png(&image, Some(5669)).unwrap();

        autoreleasepool(|_| unsafe {
            let pasteboard: *mut AnyObject =
                msg_send![class!(NSPasteboard), pasteboardWithUniqueName];
            write_png(pasteboard, &png).unwrap();

            let png_type = NSString::from_str(PASTEBOARD_TYPE_PNG);
            let stored: Option<Retained<NSData>> = msg_send![pasteboard, dataForType: &*png_type];
            assert_eq!(stored.expect("PNG data on the pasteboard").to_vec(), png);

            // Apps that only understand TIFF still get a picture.
            let tiff_type = NSString::from_str("public.tiff");
            let tiff: Option<Retained<NSData>> = msg_send![pasteboard, dataForType: &*tiff_type];
            println!(
                "TIFF offered by the pasteboard: {:?} bytes",
                tiff.map(|d| d.len())
            );

            let _: () = msg_send![pasteboard, releaseGlobally];
        });
    }

    #[test]
    fn missing_pasteboard_is_an_error() {
        assert!(write_png(std::ptr::null_mut(), b"png").is_err());
    }

    fn shortcut(text: &str) -> Shortcut {
        text.parse().unwrap()
    }

    fn preferences(xml_entries: &str) -> plist::Value {
        let xml = format!(
            r#"<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict><key>AppleSymbolicHotKeys</key><dict>{xml_entries}</dict></dict></plist>"#
        );
        plist::Value::from_reader_xml(xml.as_bytes()).unwrap()
    }

    #[test]
    fn factory_bindings_conflict_when_nothing_is_configured() {
        let bindings = active_screenshot_bindings(None);
        assert!(conflicts_with(&shortcut("Cmd+Shift+4"), &bindings));
        assert!(conflicts_with(&shortcut("Cmd+Shift+3"), &bindings));
        assert!(conflicts_with(&shortcut("Cmd+Shift+5"), &bindings));
        assert!(conflicts_with(&shortcut("Ctrl+Cmd+Shift+4"), &bindings));
        assert!(!conflicts_with(&shortcut("Ctrl+Shift+4"), &bindings));
        assert!(!conflicts_with(&shortcut("Cmd+Shift+2"), &bindings));
        assert!(!conflicts_with(&shortcut("Cmd+Shift+S"), &bindings));
    }

    #[test]
    fn disabled_system_shortcut_no_longer_conflicts() {
        let prefs = preferences(
            r#"<key>30</key><dict><key>enabled</key><false/>
               <key>value</key><dict><key>parameters</key>
               <array><integer>52</integer><integer>21</integer><integer>1179648</integer></array>
               <key>type</key><string>standard</string></dict></dict>"#,
        );
        let bindings = active_screenshot_bindings(Some(&prefs));
        assert!(!conflicts_with(&shortcut("Cmd+Shift+4"), &bindings));
        // The other screenshot shortcuts keep their factory state.
        assert!(conflicts_with(&shortcut("Cmd+Shift+3"), &bindings));
    }

    #[test]
    fn rebound_system_shortcut_conflicts_on_its_new_keys() {
        // "Area to file" moved to ⌥⌘7 (key code 26, option|command = 1572864).
        let prefs = preferences(
            r#"<key>30</key><dict><key>enabled</key><true/>
               <key>value</key><dict><key>parameters</key>
               <array><integer>55</integer><integer>26</integer><integer>1572864</integer></array>
               </dict></dict>"#,
        );
        let bindings = active_screenshot_bindings(Some(&prefs));
        assert!(!conflicts_with(&shortcut("Cmd+Shift+4"), &bindings));
        assert!(conflicts_with(&shortcut("Alt+Cmd+7"), &bindings));
    }
}
