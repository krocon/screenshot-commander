//! macOS specifics: screen recording permission, overlay window level,
//! PNG pasteboard and detection of the system screenshot shortcuts.

use std::os::unix::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread;

use objc2::rc::{Retained, autoreleasepool};
use objc2::runtime::AnyObject;
use objc2::{class, msg_send};
use objc2_foundation::{NSData, NSString};
use tauri::{AppHandle, Manager, WebviewWindow};
use tauri_plugin_global_shortcut::{Code, Modifiers, Shortcut};

use crate::error::{AppError, AppResult, ErrorCode};
use crate::platform::CapturePermission;
use crate::state::{AppState, Phase};

/// Early-exit CLI flag used to probe `CGPreflightScreenCaptureAccess` in a
/// fresh process (macOS caches a denied result for the lifetime of a process).
const ARG_CHECK_SCREEN_CAPTURE: &str = "--check-screen-capture";
/// Passed across an automatic `tccutil reset` relaunch so the restarted
/// instance prompts cleanly once instead of looping.
const ARG_AFTER_RESET_PREFIX: &str = "--after-permission-reset";

const SCREEN_CAPTURE_SETTINGS_URL: &str =
    "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture";

static AFTER_RESET: AtomicBool = AtomicBool::new(false);
static RELAUNCHING: AtomicBool = AtomicBool::new(false);
static PROBING_ON_FOCUS: AtomicBool = AtomicBool::new(false);

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum ResetNotice {
    Ok,
    Failed,
}

#[derive(Debug, Clone, PartialEq, Eq)]
struct AppBundleInfo {
    bundle_id: String,
    bundle_path: PathBuf,
}

#[link(name = "CoreGraphics", kind = "framework")]
unsafe extern "C" {
    fn CGPreflightScreenCaptureAccess() -> bool;
    fn CGRequestScreenCaptureAccess() -> bool;
}

pub fn screen_capture_allowed() -> bool {
    // SAFETY: plain C function without arguments, callable from any thread.
    unsafe { CGPreflightScreenCaptureAccess() }
}

fn parse_reset_arg(args: &[String]) -> Option<ResetNotice> {
    args.iter().find_map(|arg| {
        if arg == ARG_AFTER_RESET_PREFIX {
            Some(ResetNotice::Ok)
        } else if let Some(status) = arg.strip_prefix(&format!("{ARG_AFTER_RESET_PREFIX}=")) {
            if status == "failed" {
                Some(ResetNotice::Failed)
            } else {
                Some(ResetNotice::Ok)
            }
        } else {
            None
        }
    })
}

pub fn handle_early_args(args: &[String]) {
    if args.iter().any(|arg| arg == ARG_CHECK_SCREEN_CAPTURE) {
        std::process::exit(if screen_capture_allowed() { 0 } else { 1 });
    }
    if parse_reset_arg(args).is_some() {
        AFTER_RESET.store(true, Ordering::SeqCst);
    }
}

pub fn log_startup_reset_notice(args: &[String]) {
    match parse_reset_arg(args) {
        Some(ResetNotice::Ok) => {
            log::info!("reset stale ScreenCapture TCC entry before relaunch");
        }
        Some(ResetNotice::Failed) => {
            log::warn!("tccutil could not reset ScreenCapture entry before relaunch");
        }
        None => {}
    }
}

fn validate_bundle_info(bundle_id: String, bundle_path: PathBuf) -> Option<AppBundleInfo> {
    if bundle_id.is_empty()
        || !bundle_id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_'))
    {
        return None;
    }
    let is_app_bundle = bundle_path
        .extension()
        .is_some_and(|ext| ext.eq_ignore_ascii_case("app"))
        && bundle_path.is_dir();
    if !is_app_bundle {
        return None;
    }
    Some(AppBundleInfo {
        bundle_id,
        bundle_path,
    })
}

fn app_bundle_info() -> Option<AppBundleInfo> {
    autoreleasepool(|_| {
        // SAFETY: NSBundle is always available in Foundation; selectors match
        // the standard mainBundle / bundleIdentifier / bundlePath APIs.
        unsafe {
            let bundle: *mut AnyObject = msg_send![class!(NSBundle), mainBundle];
            if bundle.is_null() {
                return None;
            }
            let id: Option<Retained<NSString>> = msg_send![bundle, bundleIdentifier];
            let path: Option<Retained<NSString>> = msg_send![bundle, bundlePath];
            validate_bundle_info(id?.to_string(), PathBuf::from(path?.to_string()))
        }
    })
}

/// Checks `CGPreflightScreenCaptureAccess` in a brand-new child process of this
/// executable so macOS's per-process negative cache does not hide a grant the
/// user just enabled in System Settings.
fn probe_screen_capture_fresh() -> Option<bool> {
    let exe = std::env::current_exe().ok()?;
    let status = Command::new(exe)
        .arg(ARG_CHECK_SCREEN_CAPTURE)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .status()
        .ok()?;
    Some(status.success())
}

fn build_relaunch_args(
    pid: u32,
    info: &AppBundleInfo,
    reset_tcc: bool,
    capture_after: bool,
) -> Vec<String> {
    let pid_arg = pid.to_string();
    let bundle_path = info.bundle_path.to_string_lossy().into_owned();
    if reset_tcc {
        let script = format!(
            "i=0\n\
             while kill -0 \"$1\" 2>/dev/null && [ \"$i\" -lt 100 ]; do\n\
               sleep 0.05\n\
               i=$((i + 1))\n\
             done\n\
             sleep 0.1\n\
             if /usr/bin/tccutil reset ScreenCapture \"$2\" >/dev/null 2>&1; then\n\
               status=ok\n\
             else\n\
               status=failed\n\
             fi\n\
             exec /usr/bin/open -n \"$3\" --args --capture {ARG_AFTER_RESET_PREFIX}=\"$status\""
        );
        vec![
            "-c".to_owned(),
            script,
            "_".to_owned(),
            pid_arg,
            info.bundle_id.clone(),
            bundle_path,
        ]
    } else if capture_after {
        let script = "i=0\n\
                      while kill -0 \"$1\" 2>/dev/null && [ \"$i\" -lt 100 ]; do\n\
                        sleep 0.05\n\
                        i=$((i + 1))\n\
                      done\n\
                      sleep 0.1\n\
                      exec /usr/bin/open -n \"$2\" --args --capture"
            .to_owned();
        vec![
            "-c".to_owned(),
            script,
            "_".to_owned(),
            pid_arg,
            bundle_path,
        ]
    } else {
        let script = "i=0\n\
                      while kill -0 \"$1\" 2>/dev/null && [ \"$i\" -lt 100 ]; do\n\
                        sleep 0.05\n\
                        i=$((i + 1))\n\
                      done\n\
                      sleep 0.1\n\
                      exec /usr/bin/open -n \"$2\""
            .to_owned();
        vec![
            "-c".to_owned(),
            script,
            "_".to_owned(),
            pid_arg,
            bundle_path,
        ]
    }
}

/// Spawns a detached helper that waits for this process to exit, optionally
/// resets our stale `ScreenCapture` TCC entry while quit, and opens this exact
/// `.app` bundle again.
fn schedule_relaunch(
    app: &AppHandle,
    info: &AppBundleInfo,
    reset_tcc: bool,
    capture_after: bool,
) -> bool {
    if RELAUNCHING.swap(true, Ordering::SeqCst) {
        return true;
    }
    let args = build_relaunch_args(std::process::id(), info, reset_tcc, capture_after);
    let mut command = Command::new("/bin/sh");
    command
        .args(&args)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .process_group(0);

    match command.spawn() {
        Ok(_) => {
            app.exit(0);
            true
        }
        Err(error) => {
            log::warn!("cannot schedule relaunch for {}: {error}", info.bundle_id);
            RELAUNCHING.store(false, Ordering::SeqCst);
            false
        }
    }
}

pub fn ensure_screen_capture(app: &AppHandle) -> AppResult<CapturePermission> {
    if screen_capture_allowed() {
        return Ok(CapturePermission::Allowed);
    }

    let can_relaunch = app.state::<AppState>().lock().shot.is_none();
    if can_relaunch && let Some(info) = app_bundle_info() {
        // Probe in a fresh child process first: if the user already allowed
        // Screen Recording in System Settings (clicking "Later" instead of
        // restarting), a new process sees it immediately and we must NOT reset
        // TCC — just relaunch cleanly into capture.
        if probe_screen_capture_fresh() == Some(true) {
            log::info!(
                "screen recording is granted in System Settings; relaunching {} to apply it",
                info.bundle_id
            );
            if schedule_relaunch(app, &info, false, true) {
                return Ok(CapturePermission::Restarting);
            }
        } else if !AFTER_RESET.load(Ordering::SeqCst) {
            // A stale TCC entry (for instance after switching from ad-hoc or
            // Apple Development signing to Developer ID) stays toggled ON in
            // System Settings while macOS silently rejects this binary. Reset
            // our own entry while quit and relaunch so macOS prompts cleanly
            // for the current signature.
            log::info!(
                "screen recording is denied for {}; resetting ScreenCapture TCC entry and relaunching",
                info.bundle_id
            );
            if schedule_relaunch(app, &info, true, true) {
                return Ok(CapturePermission::Restarting);
            }
        }
    }

    // Shows the system prompt the first time and registers the app in
    // System Settings › Privacy & Security › Screen Recording. Without the
    // permission the OS silently returns only the desktop wallpaper.
    // SAFETY: see above.
    if unsafe { CGRequestScreenCaptureAccess() } {
        return Ok(CapturePermission::Allowed);
    }
    Err(AppError::new(
        ErrorCode::PermissionDenied,
        "screen recording is not allowed for this app",
    ))
}

/// If the editor is sitting on the permission-denied screen and the user just
/// returned from System Settings after enabling Screen Recording, automatically
/// relaunch so the grant takes effect without a manual quit.
pub fn on_main_window_focused(app: &AppHandle) {
    let should_probe = {
        let state = app.state::<AppState>();
        let inner = state.lock();
        inner.permission_denied
            && inner.shot.is_none()
            && inner.phase == Phase::Idle
            && !RELAUNCHING.load(Ordering::SeqCst)
    };
    if !should_probe || PROBING_ON_FOCUS.swap(true, Ordering::SeqCst) {
        return;
    }

    let app = app.clone();
    thread::spawn(move || {
        let _guard = ResetFlagOnDrop(&PROBING_ON_FOCUS);
        let Some(info) = app_bundle_info() else {
            return;
        };
        if probe_screen_capture_fresh() != Some(true) {
            return;
        }
        let still_safe = {
            let state = app.state::<AppState>();
            let inner = state.lock();
            inner.permission_denied && inner.shot.is_none() && inner.phase == Phase::Idle
        };
        if still_safe {
            log::info!(
                "screen recording was enabled in System Settings; relaunching {}",
                info.bundle_id
            );
            let _ = schedule_relaunch(&app, &info, false, false);
        }
    });
}

struct ResetFlagOnDrop<'a>(&'a AtomicBool);

impl Drop for ResetFlagOnDrop<'_> {
    fn drop(&mut self) {
        self.0.store(false, Ordering::SeqCst);
    }
}

pub fn open_screen_capture_settings() -> AppResult<()> {
    let opened = autoreleasepool(|_| {
        let url_str = NSString::from_str(SCREEN_CAPTURE_SETTINGS_URL);
        // SAFETY: Foundation and AppKit are loaded; selectors match standard
        // NSURL and NSWorkspace APIs.
        unsafe {
            let url: Option<Retained<AnyObject>> =
                msg_send![class!(NSURL), URLWithString: &*url_str];
            let Some(url) = url else {
                return false;
            };
            let workspace: *mut AnyObject = msg_send![class!(NSWorkspace), sharedWorkspace];
            if workspace.is_null() {
                return false;
            }
            msg_send![workspace, openURL: &*url]
        }
    });
    if opened {
        return Ok(());
    }
    // Fixed arguments only; nothing user-controlled reaches the command line.
    Command::new("/usr/bin/open")
        .arg(SCREEN_CAPTURE_SETTINGS_URL)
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

    #[test]
    fn reset_argument_is_parsed_with_and_without_status() {
        let args = |items: &[&str]| items.iter().map(|s| (*s).to_owned()).collect::<Vec<_>>();
        assert_eq!(parse_reset_arg(&args(&["app", "--capture"])), None);
        assert_eq!(
            parse_reset_arg(&args(&["app", "--after-permission-reset"])),
            Some(ResetNotice::Ok)
        );
        assert_eq!(
            parse_reset_arg(&args(&["app", "--after-permission-reset=ok"])),
            Some(ResetNotice::Ok)
        );
        assert_eq!(
            parse_reset_arg(&args(&["app", "--after-permission-reset=failed"])),
            Some(ResetNotice::Failed)
        );
    }

    #[test]
    fn bundle_info_requires_valid_id_and_existing_app_directory() {
        let dir = std::env::temp_dir().join(format!("sc-bundle-test-{}.app", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();

        let valid = validate_bundle_info("com.krocon.screenshot-commander".into(), dir.clone());
        assert_eq!(
            valid,
            Some(AppBundleInfo {
                bundle_id: "com.krocon.screenshot-commander".into(),
                bundle_path: dir.clone(),
            })
        );
        assert_eq!(validate_bundle_info(String::new(), dir.clone()), None);
        assert_eq!(
            validate_bundle_info("com.krocon.bad;id".into(), dir.clone()),
            None
        );
        assert_eq!(
            validate_bundle_info("com.krocon.app".into(), std::env::temp_dir()),
            None
        );
        assert_eq!(
            validate_bundle_info(
                "com.krocon.app".into(),
                dir.with_file_name("does-not-exist.app")
            ),
            None
        );

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn unbundled_test_process_reports_no_app_bundle() {
        assert_eq!(app_bundle_info(), None);
    }

    #[test]
    fn relaunch_arguments_pass_paths_and_ids_positionally() {
        let info = AppBundleInfo {
            bundle_id: "com.krocon.screenshot-commander".into(),
            bundle_path: PathBuf::from("/Applications/Screenshot Commander.app"),
        };

        let reset = build_relaunch_args(42, &info, true, true);
        assert_eq!(reset[0], "-c");
        assert!(reset[1].contains("/usr/bin/tccutil reset ScreenCapture \"$2\""));
        assert!(reset[1].contains("--after-permission-reset="));
        assert_eq!(reset[2], "_");
        assert_eq!(reset[3], "42");
        assert_eq!(reset[4], "com.krocon.screenshot-commander");
        assert_eq!(reset[5], "/Applications/Screenshot Commander.app");

        let capture = build_relaunch_args(42, &info, false, true);
        assert!(!capture[1].contains("tccutil"));
        assert!(capture[1].contains("--args --capture"));
        assert_eq!(capture[3], "42");
        assert_eq!(capture[4], "/Applications/Screenshot Commander.app");

        let plain = build_relaunch_args(42, &info, false, false);
        assert!(!plain[1].contains("tccutil"));
        assert!(!plain[1].contains("--capture"));
        assert_eq!(plain[3], "42");
        assert_eq!(plain[4], "/Applications/Screenshot Commander.app");
    }
}
