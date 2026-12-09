//! The few strings the native side shows itself (tray menu, file dialogs).
//! Everything else is localized in the frontend.

use std::sync::OnceLock;

/// Setting value that means "use the language of the operating system".
pub const AUTO: &str = "auto";
/// Languages the app is available in.
pub const LANGUAGES: [&str; 6] = ["de", "en", "es", "fr", "pl", "ru"];
const FALLBACK: &str = "en";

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

const SPANISH: Strings = Strings {
    tray_capture: "Nueva captura",
    tray_show: "Mostrar ventana",
    tray_quit: "Salir",
    save_title: "Guardar captura",
    png_filter: "Imagen PNG",
    folder_title: "Elegir carpeta para guardar",
};

const FRENCH: Strings = Strings {
    tray_capture: "Nouvelle capture",
    tray_show: "Afficher la fenêtre",
    tray_quit: "Quitter",
    save_title: "Enregistrer la capture",
    png_filter: "Image PNG",
    folder_title: "Choisir le dossier d’enregistrement",
};

const POLISH: Strings = Strings {
    tray_capture: "Nowy zrzut ekranu",
    tray_show: "Pokaż okno",
    tray_quit: "Zakończ",
    save_title: "Zapisz zrzut ekranu",
    png_filter: "Obraz PNG",
    folder_title: "Wybierz folder zapisu",
};

const RUSSIAN: Strings = Strings {
    tray_capture: "Новый снимок экрана",
    tray_show: "Показать окно",
    tray_quit: "Завершить",
    save_title: "Сохранить снимок экрана",
    png_filter: "Изображение PNG",
    folder_title: "Выберите папку для сохранения",
};

/// The supported language for a locale such as `de_AT` or `pl-PL`.
pub fn language_for_locale(locale: &str) -> &'static str {
    let base = locale
        .trim()
        .split(['-', '_', '.'])
        .next()
        .unwrap_or_default()
        .to_ascii_lowercase();
    LANGUAGES
        .iter()
        .copied()
        .find(|language| *language == base)
        .unwrap_or(FALLBACK)
}

fn system_language() -> &'static str {
    static LANGUAGE: OnceLock<&'static str> = OnceLock::new();
    LANGUAGE.get_or_init(|| language_for_locale(&sys_locale::get_locale().unwrap_or_default()))
}

/// The language to use for the `language` setting: the chosen one, or the
/// system's for `auto` and anything unknown.
pub fn resolve(setting: &str) -> &'static str {
    LANGUAGES
        .iter()
        .copied()
        .find(|language| *language == setting)
        .unwrap_or_else(system_language)
}

/// Normalises a stored `language` setting.
pub fn sanitize_setting(setting: &str) -> String {
    let wanted = setting.trim().to_ascii_lowercase();
    if LANGUAGES.contains(&wanted.as_str()) {
        wanted
    } else {
        AUTO.to_owned()
    }
}

pub fn strings(language: &str) -> &'static Strings {
    match language {
        "de" => &GERMAN,
        "es" => &SPANISH,
        "fr" => &FRENCH,
        "pl" => &POLISH,
        "ru" => &RUSSIAN,
        _ => &ENGLISH,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn locales_map_to_supported_languages() {
        assert_eq!(language_for_locale("de-AT"), "de");
        assert_eq!(language_for_locale("pl_PL.UTF-8"), "pl");
        assert_eq!(language_for_locale("RU"), "ru");
        assert_eq!(language_for_locale("fr"), "fr");
        assert_eq!(language_for_locale("es-419"), "es");
        assert_eq!(language_for_locale("ja-JP"), "en");
        assert_eq!(language_for_locale(""), "en");
    }

    #[test]
    fn an_explicit_language_wins_over_the_system() {
        for language in LANGUAGES {
            assert_eq!(resolve(language), language);
        }
        assert!(LANGUAGES.contains(&resolve(AUTO)));
        assert!(LANGUAGES.contains(&resolve("klingon")));
    }

    #[test]
    fn unknown_settings_become_auto() {
        assert_eq!(sanitize_setting(" FR "), "fr");
        assert_eq!(sanitize_setting("auto"), AUTO);
        assert_eq!(sanitize_setting("xx"), AUTO);
        assert_eq!(sanitize_setting(""), AUTO);
    }

    #[test]
    fn every_language_has_its_own_strings() {
        let quits: Vec<&str> = LANGUAGES
            .iter()
            .map(|language| strings(language).tray_quit)
            .collect();
        let mut unique = quits.clone();
        unique.sort_unstable();
        unique.dedup();
        assert_eq!(unique.len(), LANGUAGES.len());
        assert_eq!(strings("xx").tray_quit, ENGLISH.tray_quit);
    }
}
