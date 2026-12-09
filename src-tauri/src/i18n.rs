//! The few strings the native side shows itself (tray menu, file dialogs).
//! Everything else is localized in the frontend.

use std::sync::OnceLock;

pub struct Strings {
    pub tray_capture: &'static str,
    pub tray_show: &'static str,
    pub tray_quit: &'static str,
    pub save_title: &'static str,
    pub png_filter: &'static str,
    pub folder_title: &'static str,
}

const GERMAN: Strings = Strings {
    tray_capture: "Neuer Screenshot",
    tray_show: "Fenster anzeigen",
    tray_quit: "Beenden",
    save_title: "Screenshot speichern",
    png_filter: "PNG-Bild",
    folder_title: "Speicherordner wählen",
};

const ENGLISH: Strings = Strings {
    tray_capture: "New Screenshot",
    tray_show: "Show Window",
    tray_quit: "Quit",
    save_title: "Save Screenshot",
    png_filter: "PNG image",
    folder_title: "Choose Save Folder",
};

/// Two-letter UI language: `de` for German systems, otherwise `en`.
pub fn language() -> &'static str {
    static LANGUAGE: OnceLock<&'static str> = OnceLock::new();
    LANGUAGE.get_or_init(|| {
        let locale = sys_locale::get_locale().unwrap_or_default().to_lowercase();
        if locale.starts_with("de") { "de" } else { "en" }
    })
}

pub fn strings() -> &'static Strings {
    if language() == "de" {
        &GERMAN
    } else {
        &ENGLISH
    }
}
