fn main() {
    // The icons are compiled into the app (window icon, and the Dock icon of
    // a development build), but Cargo does not know that. Without this line a
    // new icon only shows up after some other change forces a rebuild.
    println!("cargo:rerun-if-changed=icons");

    // Declaring the app's commands makes them subject to the capability
    // files: each window may only call what it is explicitly allowed to.
    let manifest = tauri_build::AppManifest::new().commands(&[
        "get_bootstrap",
        "app_ready",
        "editor_ready",
        "start_capture",
        "get_shot_image",
        "copy_to_clipboard",
        "save_png",
        "update_settings",
        "set_shortcut_paused",
        "pick_save_directory",
        "open_privacy_settings",
        "get_capabilities",
        "hide_editor",
        "overlay_state",
        "overlay_image",
        "overlay_ready",
        "overlay_finish",
        "overlay_cancel",
    ]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest))
        .expect("failed to run the Tauri build script");
}
