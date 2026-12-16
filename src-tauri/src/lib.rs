//! Screenshot Commander – native side.
//!
//! Rust owns everything that touches the operating system: the global
//! shortcut, screen capture, overlay and editor windows, the clipboard and
//! files. The Angular frontend owns the UI and the annotations.

mod capture;
mod clipboard;
mod commands;
mod error;
mod geometry;
mod i18n;
mod imaging;
mod platform;
mod settings;
mod shell;
mod shortcut;
mod state;
mod tray;

use std::thread;
use std::time::Duration;

use tauri::{AppHandle, Manager, RunEvent, WindowEvent};
use tauri_plugin_log::{Target, TargetKind};

use state::AppState;

/// `--capture` starts a selection right away (also when sent to an already
/// running instance – handy for desktop shortcuts under Wayland).
const ARG_CAPTURE: &str = "--capture";
/// `--hidden` starts in the tray without showing the window.
const ARG_HIDDEN: &str = "--hidden";

/// If the frontend never reports ready, show the window anyway.
const MAIN_SHOW_FALLBACK: Duration = Duration::from_secs(4);

pub fn run() {
    let args: Vec<String> = std::env::args().collect();
    platform::handle_early_args(&args);
    let capture_on_start = args.iter().any(|arg| arg == ARG_CAPTURE);
    let start_hidden = capture_on_start || args.iter().any(|arg| arg == ARG_HIDDEN);

    let app = tauri::Builder::default()
        // Must be the first plugin: a second launch only forwards its
        // arguments to the running instance and exits.
        .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            if argv.iter().any(|arg| arg == ARG_CAPTURE) {
                capture::request(app);
            } else {
                shell::show_main(app);
            }
        }))
        .plugin(
            tauri_plugin_log::Builder::new()
                .level(if cfg!(debug_assertions) {
                    log::LevelFilter::Debug
                } else {
                    log::LevelFilter::Info
                })
                // Only this app's own messages; the libraries are chatty.
                .level_for("tao", log::LevelFilter::Warn)
                .level_for("wry", log::LevelFilter::Warn)
                .level_for("tauri", log::LevelFilter::Warn)
                .targets([
                    Target::new(TargetKind::Stdout),
                    Target::new(TargetKind::LogDir { file_name: None }),
                ])
                .build(),
        )
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(shortcut::handle)
                .build(),
        )
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            commands::get_bootstrap,
            commands::app_ready,
            commands::editor_ready,
            commands::start_capture,
            commands::get_shot_image,
            commands::copy_to_clipboard,
            commands::save_png,
            commands::update_settings,
            commands::set_shortcut_paused,
            commands::pick_save_directory,
            commands::open_privacy_settings,
            commands::get_capabilities,
            commands::hide_editor,
            commands::overlay_state,
            commands::overlay_image,
            commands::overlay_ready,
            commands::overlay_finish,
            commands::overlay_cancel,
        ])
        .setup(move |app| {
            let handle = app.handle().clone();
            platform::log_startup_notes(&args);
            setup(&handle, start_hidden, capture_on_start);
            Ok(())
        })
        .on_window_event(|window, event| match event {
            WindowEvent::CloseRequested { api, .. } => {
                // Closing never quits: the app lives on in the tray so the
                // shortcut keeps working. Quit via tray menu or Cmd+Q.
                api.prevent_close();
                let app = window.app_handle();
                if window.label() == shell::MAIN {
                    shell::hide_main(app);
                } else {
                    capture::cancel(app);
                }
            }
            WindowEvent::Focused(true) if window.label() == shell::MAIN => {
                platform::on_main_window_focused(window.app_handle());
            }
            _ => {}
        })
        .build(tauri::generate_context!())
        .expect("Screenshot Commander could not start");

    app.run(|app, event| match event {
        #[cfg(target_os = "macos")]
        RunEvent::Reopen {
            has_visible_windows,
            ..
        } => {
            if !has_visible_windows {
                shell::show_main(app);
            }
        }
        RunEvent::Exit => shortcut::release_all(app),
        _ => {}
    });
}

fn setup(app: &AppHandle, start_hidden: bool, capture_on_start: bool) {
    let state = app.state::<AppState>();

    let settings = settings::load(app, &shortcut::default_accelerator(app));
    let language = i18n::resolve(&settings.language);
    let status = shortcut::activate(app, &settings.shortcut);
    if let Some(error) = status.error {
        log::warn!(
            "capture shortcut {} is not active: {error:?}",
            status.accelerator
        );
    }
    {
        let mut inner = state.lock();
        inner.settings = settings;
        inner.shortcut = status;
        inner.start_hidden = start_hidden;
    }

    if let Err(error) = tray::create(app, language) {
        log::warn!("no tray icon: {error}");
    }

    capture::prewarm(app);

    if capture_on_start {
        capture::request(app);
    } else if !start_hidden {
        let app = app.clone();
        thread::spawn(move || {
            thread::sleep(MAIN_SHOW_FALLBACK);
            if !app.state::<AppState>().lock().main_ready {
                log::warn!("frontend did not report ready, showing the window anyway");
                shell::show_main(&app);
            }
        });
    }
}
