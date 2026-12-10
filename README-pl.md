[English](README.md) · [Deutsch](README-de.md) · [Français](README-fr.md) · [Español](README-es.md) · **Polski** · [Русский](README-ru.md)

<p align="center">
  <img src="src-tauri/icons/128x128.png" width="96" height="96" alt="Ikona aplikacji Screenshot Commander">
</p>

<h1 align="center">Screenshot Commander</h1>

<p align="center">
  <b>Naciśnij skrót, przeciągnij po obszarze, dodaj adnotacje, skopiuj jako PNG –<br>
  i wklej do czatu z AI albo dowolnej innej aplikacji. Dla systemów macOS, Windows i Linux.</b>
</p>

Screenshot Commander to mały, szybki pomocnik do zrzutów ekranu i adnotacji. Notatki tekstowe, półprzezroczyste zakreślenia, strzałki i linie odręczne pozostają osobnymi obiektami, które możesz zaznaczać, przesuwać i zmieniać, dopóki nie skopiujesz lub nie zapiszesz obrazu. To celowo nie jest edytor grafiki.

Aplikacja powstała w oparciu o Tauri 2 (Rust) i Angular 22 (zoneless, sygnały, komponenty standalone).

## Jak to działa

1. Naciśnij **skrót** (domyślnie `Ctrl+Shift+4`, zob. [Skrót globalny](#skrót-globalny)) albo wybierz „Nowy zrzut ekranu” w menu zasobnika systemowego.
2. Ekran zostaje zamrożony i przyciemniony. **Przeciągnij po obszarze**; na bieżąco widać jego rozmiar w pikselach. `Esc` lub kliknięcie prawym przyciskiem anuluje, samo kliknięcie jest ignorowane.
3. Obszar otwiera się w **edytorze**. Wybierz narzędzie i zacznij.
4. **Kopiuj** umieszcza gotowy obraz w schowku jako PNG. Edytor pozostaje otwarty.

Zamknięcie okna nie kończy pracy aplikacji: działa ona dalej w zasobniku systemowym lub na pasku menu, żeby skrót pozostał dostępny. Aplikację zakończysz z menu zasobnika (w macOS także skrótem `⌘Q`).

### Narzędzia

| Narzędzie      | Klawisz | Działanie                                                                                                                    |
| -------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Zaznaczanie    | `V`     | Kliknij obiekt, przeciągnij go, zmień za pomocą uchwytów. Kliknij tekst dwukrotnie, aby go edytować.                         |
| Tekst          | `T`     | Kliknij, aby wstawić tekst, i od razu pisz. `Enter` zaczyna nowy wiersz, `Esc` lub kliknięcie w innym miejscu kończy edycję. |
| Zakreślacz     | `H`     | Przeciągnij prostokąt; domyślnie żółty, z kryciem 40%.                                                                       |
| Strzałka       | `A`     | Przeciągnij od początku do grotu. `Shift` przyciąga kierunek do kroków co 45°. Początek i grot mają własne uchwyty.          |
| Linia odręczna | `P`     | Rysuj z wciśniętym przyciskiem myszy. Linia jest wygładzana; jej grubość można regulować (domyślnie 6 px).                   |

- **Kolory** `1`–`4`: czerwony `#F04438`, zielony `#16A34A`, żółty `#FACC15`, czarny `#171717`. Kolor dotyczy aktywnego narzędzia (i jest zapamiętywany osobno dla każdego narzędzia) albo zmienia kolor zaznaczonego obiektu.
- **Rozmiar tekstu**, **krycie zakreślacza** i **grubość linii** pojawiają się na pasku narzędzi wtedy, gdy mają zastosowanie. Przeciągnięcie narożnika tekstu skaluje czcionkę.
- `Delete`/`Backspace` usuwa zaznaczony obiekt. `Esc` wycofuje się krok po kroku (anulowanie przeciągania → odznaczenie obiektu → narzędzie zaznaczania).
- `⌘/Ctrl+Z` – cofnij, `⇧⌘Z` lub `Ctrl+Y` – ponów, `⌘/Ctrl+C` – kopiuj, `⌘/Ctrl+S` – zapisz (natywne okno dialogowe).
- Gdy aktywne jest narzędzie do rysowania, na mysz reaguje tylko aktualnie zaznaczony obiekt, więc istniejące obiekty nigdy nie przeszkadzają w narysowaniu na nich nowego.

**Warstwy:** zakreślenia są zawsze na samym dole, strzałki i linie odręczne nad nimi, a tekst na wierzchu; w obrębie jednej warstwy nowszy obiekt jest z przodu.

### Ustawienia

Otwiera je ikona suwaków na pasku narzędzi: skrót globalny, folder zapisu, domyślne kolory strzałki, tekstu, zakreślacza i linii odręcznej, krycie zakreślacza, grubość linii odręcznej, język oraz „Zamknij okno po skopiowaniu”. Każda zmiana działa od razu. Ustawienia są zapisywane w pliku `settings.json` w folderze konfiguracyjnym aplikacji.

### Skrót globalny

- **Windows, Linux (X11):** `Ctrl+Shift+4`.
- **macOS:** `⌘⇧4` jest zajęty przez systemowy zrzut ekranu. Dopóki ten skrót jest aktywny w Ustawieniach systemowych, aplikacja używa `⌃⇧4`. Jeśli jest tam wyłączony (Klawiatura › Skróty klawiszowe › Zrzuty ekranu), aplikacja przejmuje `⌘⇧4` przy pierwszym uruchomieniu. Jeśli wybierzesz skrót, z którego korzysta sam macOS, aplikacja cię o tym poinformuje.
- **Linux (Wayland):** aplikacje nie mogą tam rejestrować skrótów globalnych. Zamiast tego dodaj w ustawieniach klawiatury swojego pulpitu skrót dla polecenia `screenshot-commander --capture`; wywołanie zostanie przekazane do działającej instancji.

Wiersz poleceń: `--capture` od razu rozpoczyna przechwytywanie, `--hidden` uruchamia aplikację w zasobniku, bez okna.

### Języki

Niemiecki, angielski, hiszpański, francuski, polski i rosyjski. Aplikacja używa języka systemu, a jeśli go nie obsługuje – angielskiego; język można też wybrać w ustawieniach.

## Platformy

Uczciwie o stanie prac: **jak dotąd uruchomiono i sprawdzono tylko wersję dla macOS.** Wersje dla systemów Windows i Linux są zaimplementowane i się kompilują, ale nie zostały jeszcze uruchomione na prawdziwym systemie.

| Platforma     | Przechwytywanie                                  | Zaznaczanie obszaru                 | Skrót                 | Schowek                                        | Stan                                                                              |
| ------------- | ------------------------------------------------ | ----------------------------------- | --------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------- |
| macOS 12+     | CoreGraphics (przez `xcap`)                      | własna nakładka na każdym ekranie   | tak                   | `public.png` w schowku systemowym (pasteboard) | **przetestowano** w macOS 27.2, Apple Silicon, jeden ekran Retina (2x)            |
| Windows 10/11 | GDI (przez `xcap`)                               | własna nakładka na każdym monitorze | tak                   | `PNG` + `CF_DIBV5` (przez `arboard`)           | kontrola typów przechodzi dla `x86_64-pc-windows-msvc`, **nie uruchomiono**       |
| Linux X11     | XCB (przez `xcap`)                               | własna nakładka na każdym monitorze | tak (X11 grab)        | `image/png` (przez `arboard`)                  | skompilowano w kontenerze z Debianem, testy Rusta przechodzą, **nie uruchomiono** |
| Linux Wayland | portal pulpitu XDG (`Screenshot`, interaktywnie) | zaznaczanie zapewniane przez pulpit | nie, zob. `--capture` | protokół data-control lub XWayland             | skompilowano, **nie uruchomiono**; zależy od portalu i kompozytora                |

W szczególności nie przetestowano: pracy z kilkoma monitorami, mieszanych współczynników skalowania, systemu Windows przy DPI 125/150%, środowisk GNOME i KDE w Waylandzie ani menedżerów okien X11 spoza standardowych pulpitów.

### Znane ograniczenia

- **Zaznaczenie w obrębie jednego monitora.** Każdy ekran dostaje własną nakładkę; zaznaczenie nie może przekroczyć granicy monitora.
- **Uprawnienie w macOS.** Przy pierwszym przechwytywaniu macOS prosi o zgodę na „Nagrywanie ekranu”. Po jej udzieleniu aplikację trzeba uruchomić ponownie. Bez tego uprawnienia aplikacja wyświetla wyjaśnienie z przyciskiem prowadzącym do Ustawień systemowych. Kompilacje bez certyfikatu do podpisywania są podpisywane tylko ad hoc: po każdej ponownej kompilacji uprawnienie przestaje obowiązywać (`tccutil reset ScreenCapture com.krocon.screenshot-commander`, a potem trzeba zezwolić ponownie). Jeśli w pęku kluczy na Macu jest certyfikat do podpisywania, `npm run app:build` podpisuje nim aplikację i uprawnienie pozostaje po ponownej kompilacji.
- **macOS, przestarzałe API przechwytywania.** `xcap` korzysta z `CGWindowListCreateImage`. Działa to w macOS 27, ale Apple oznaczył to API jako przestarzałe; następnym krokiem byłoby przejście na ScreenCaptureKit, które dotyczy tylko pliku `capture.rs`.
- **Profil kolorów.** Piksele są pobierane bez zmian i nie jest osadzany żaden profil ICC. Na ekranach o szerokim gamucie kolory mogą w innych programach wyglądać nieco inaczej. Nie badano tego.
- **Zablokowany lub uśpiony ekran.** Aplikacja zgłasza „Nie znaleziono żadnego ekranu”.
- **Wayland.** Zaznaczanie i przechwytywanie wykonuje portal pulpitu, więc wygląd i obsługa tego kroku zależą od GNOME/KDE. Zrzut z portalu nie zawiera współczynnika skalowania; edytor używa współczynnika własnego okna. To, czy schowek działa bez XWayland, zależy od tego, czy kompozytor udostępnia protokół data-control.
- **Zasobnik w Linuksie.** Ikona w zasobniku wymaga obsługi AppIndicator (w GNOME jest to rozszerzenie). Gdy ikony nie ma, ponowne uruchomienie aplikacji przywraca okno.
- **Tekst.** Brak automatycznego zawijania wierszy; „zmiana rozmiaru pola tekstowego” zmienia rozmiar czcionki.
- **Linie odręczne** można przesuwać, zmieniać ich kolor oraz pogrubiać lub pocieniać, ale nie można zmieniać ich kształtu.
- **Nakładka nad aplikacjami pełnoekranowymi i na innych biurkach Spaces (macOS)** jest przewidziana, ale nieprzetestowana.

## Instalacja

**Wersja 0.1.0** jest dostępna na [stronie wydań w GitHubie](https://github.com/krocon/screenshot-commander/releases). To pierwsze wydanie: dotąd przetestowano tylko macOS (zob. [Platformy](#platformy)).

| System | Wymagania | Pakiet |
| --- | --- | --- |
| macOS | 12 Monterey lub nowszy, Apple Silicon lub Intel | `.dmg` (uniwersalny) |
| Windows | 10 / 11 (x64) | `-setup.exe` (bez uprawnień administratora) lub `.msi` |
| Linux | x86_64, WebKitGTK 4.1, PipeWire – Ubuntu 24.04+, Debian 13+, Fedora 40+ | `.deb`, `.rpm`, `.AppImage` |

Pakiety **nie są podpisane certyfikatem dewelopera**:

- **macOS:** pierwsze uruchomienie trzeba potwierdzić: kliknij aplikację prawym przyciskiem → _Otwórz_ albo Ustawienia systemowe → Prywatność i ochrona → _Otwórz mimo to_. Jeśli macOS twierdzi, że aplikacja „jest uszkodzona”, usuń znacznik ustawiony przy pobieraniu: `xattr -dr com.apple.quarantine "/Applications/Screenshot Commander.app"`.
- **Windows:** SmartScreen wyświetla ostrzeżenie: _Więcej informacji_ → _Uruchom mimo to_.

Przy pierwszym przechwytywaniu macOS prosi o zgodę na „Nagrywanie ekranu”; po aktualizacji aplikacji trzeba jej udzielić ponownie (zob. [Znane ograniczenia](#znane-ograniczenia)).

## Praca nad projektem

Wymagania: Node.js 22 lub nowszy, Rust 1.92 lub nowszy oraz [wymagania wstępne Tauri](https://tauri.app/start/prerequisites/) dla twojej platformy.

W Linuksie dodatkowo (Debian/Ubuntu):

```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev libpipewire-0.3-dev libclang-dev clang pkg-config libxcb1-dev libxcb-randr0-dev libxcb-shm0-dev libwayland-dev libdbus-1-dev libgbm-dev libegl-dev
```

```bash
npm install
```

```bash
npm run dev
```

`npm run dev` uruchamia aplikację z hot reload. Pozostałe polecenia:

| Polecenie            | Przeznaczenie                                                                 |
| -------------------- | ----------------------------------------------------------------------------- |
| `npm start`          | Sam frontend w przeglądarce (`http://localhost:4200`), backend demonstracyjny |
| `npm test`           | Testy frontendu (Vitest przez `ng test`)                                      |
| `npm run test:rust`  | Testy Rusta                                                                   |
| `npm run scripts:test` | Sprawdza wersję, skrypty wydań i stronę promocyjną |
| `npm run site:test`  | Sprawdza stronę promocyjną w `site/`                                          |
| `npm run site:shots` | Tworzy od nowa obrazy strony promocyjnej (wymaga `npm start` i Chrome)        |
| `npm run app:build`  | Kompilacja wydania z instalatorami dla bieżącej platformy                     |

W przeglądarce backend demonstracyjny dostarcza narysowany „zrzut ekranu”. `?overlay` pokazuje nakładkę zaznaczania, `?empty` – stan pusty, `?scale=1` symuluje ekran 1x, a `?lang=fr` wymusza język.

`npm run app:build` tworzy, zależnie od systemu, `.app`/`.dmg`, `.msi`/instalator NSIS albo `.deb`/`.rpm`/AppImage w katalogu `src-tauri/target/release/bundle/`. Na Macu polecenie podpisuje aplikację certyfikatem z pęku kluczy, jeśli taki jest („Developer ID Application”, a w razie jego braku „Apple Development”); `APPLE_SIGNING_IDENTITY=-` to wyłącza. Bez certyfikatu oraz w kompilacjach z GitHuba aplikacja dostaje tylko podpis ad hoc. `.github/workflows/build.yml` kompiluje i testuje na wszystkich trzech systemach.

Wydania: `.github/workflows/release.yml` buduje pakiety dla wszystkich trzech systemów (macOS jako aplikacja uniwersalna) i dołącza je do szkicu wydania na GitHubie. Wersję, listę kontrolną i podpisywanie opisuje [docs/release.md](docs/release.md) (po angielsku).

## Architektura

Angular odpowiada za interfejs, narzędzia i adnotacje. Rust zajmuje się wszystkim, co dotyka systemu operacyjnego. Okna webview nie mają dostępu do systemu plików, powłoki ani wtyczek – wyłącznie do poleceń wymienionych poniżej.

```text
src/app/
  core/backend/      Backend (abstrakcyjna granica ze stroną natywną), implementacja Tauri i demonstracyjna
  core/i18n/         wszystkie teksty, jeden plik na język
  core/shortcut/     nagrywanie i wyświetlanie skrótów
  capture/           nakładka zaznaczania i jej obliczenia współrzędnych
  editor/
    models/          typy adnotacji, geometria, układ tekstu, paleta (czyste funkcje)
    services/        dokument + cofanie/ponawianie, stan interfejsu, renderer eksportu, pomiar tekstu
    stage/           obszar roboczy: zrzut ekranu + warstwa SVG + obsługa wskaźnika
    toolbar/         pasek narzędzi
  settings/          popover ustawień
src-tauri/src/
  capture.rs         przebieg: zamrożenie → nakładka → przycięcie → edytor
  shell.rs           pokazywanie, ukrywanie i dopasowywanie okna edytora
  shortcut.rs        skrót globalny (oficjalna wtyczka), Esc podczas zaznaczania
  clipboard.rs       dane obrazu do schowka
  imaging.rs         przycinanie, kompozycja, PNG (czyste, przetestowane)
  geometry.rs        współrzędne, rozmiar okna, dopasowanie monitora (czyste, przetestowane)
  settings.rs        wczytywanie, sprawdzanie i zapisywanie ustawień
  i18n.rs            nieliczne teksty natywne (menu zasobnika, okna dialogowe)
  platform/          wszystko, co zależy od systemu operacyjnego, za jednym interfejsem
  commands.rs        polecenia dla frontendu
site/                statyczna strona promocyjna (sześć języków)
```

**Przechwytywanie.** Po naciśnięciu skrótu okno edytora zostaje ukryte, następnie przechwytywany jest każdy ekran i dopiero wtedy pojawiają się okna nakładki z zamrożonym obrazem. Dzięki temu nakładka i aplikacja nigdy nie trafią na zrzut ekranu. Okna nakładki są przygotowywane przy starcie i pokazują się dopiero po zdekodowaniu swojego obrazu. Zaznaczenie jest przeliczane na piksele obrazu na podstawie rzeczywistych rozmiarów okna i obrazu, a nie przez `devicePixelRatio`.

**Dokument.** Adnotacje to niezmienne obiekty ze stałym identyfikatorem, zapisane we **współrzędnych pikseli obrazu**. Cofanie/ponawianie przechowuje nazwane kroki (`add-arrow`, `move`, `recolor` …) jako odwołania do tych obiektów, nigdy sam zrzut ekranu. Przeciąganie i pisanie przebiegają jako „gest”: podgląd bez historii, a na końcu jeden krok.

**Eksport.** Zrzut ekranu pozostaje nietkniętą warstwą rastrową w procesie Rusta. Aby skopiować lub zapisać obraz, frontend rysuje same adnotacje na przezroczystym elemencie canvas o rozmiarze dokładnie takim jak zrzut ekranu i wysyła go do Rusta jako PNG. Tam warstwa jest nakładana na oryginał, kodowana jako PNG i zapisywana do schowka lub pliku. Obszary bez adnotacji pozostają identyczne co do bitu, a Rust odrzuca warstwę o innym rozmiarze. Warstwa SVG i eksport rysują przy użyciu tych samych funkcji geometrii i układu; renderer eksportu dostaje tylko dokument, więc w ogóle nie jest w stanie narysować uchwytów zaznaczenia.

**Uprawnienia.** `build.rs` deklaruje polecenia aplikacji, a `capabilities/main.json` i `capabilities/overlay.json` zezwalają każdemu rodzajowi okna tylko na jego własne. Jedynym procesem zewnętrznym jest `open` (Ustawienia systemowe macOS) ze stałymi argumentami.

## Testy

- **Frontend (169 testów):** model danych, kolejność warstw, geometria (strzałka, uchwyty, ścieżka odręczna), układ tekstu, kolory i krycie, cofanie/ponawianie, przeliczanie współrzędnych z uwzględnieniem ekranów Retina i skalowania 150%, nagrywanie skrótów, języki, renderer eksportu oraz testy integracyjne obszaru roboczego, edytora i nakładki (przełączanie narzędzi, tworzenie/edycja/przesuwanie tekstu, rysowanie i zmienianie zakreśleń, strzałek i linii odręcznych, usuwanie, cofanie/ponawianie, eksport bez interfejsu edytora, komunikaty o błędach).
- **Rust (46 testów w macOS, z czego 41 niezależnych od platformy):** sprawdzanie i ograniczanie zaznaczenia, przycinanie, kompozycja alfa, zapis i odczyt PNG (round trip) oraz rozmiar obrazu, eksport z warstwą adnotacji i bez niej, ustawienia, języki, walidacja skrótów, wykrywanie konfliktów ze skrótami systemowymi macOS, zapis PNG do (prywatnego) schowka pasteboard.
- **Sprawdzono w działającej aplikacji w macOS:** uruchomienie, przechwytywanie, nakładka zakrywająca cały ekran, zaznaczanie, edytor z właściwym obszarem, rysowanie zakreśleń i strzałek, anulowanie klawiszem `Esc`, zamknięcie okna (aplikacja działa dalej w zasobniku), zachowanie bez uprawnienia i przy zablokowanym ekranie, tryb deweloperski (`npm run dev`).
- **Jeszcze nie sprawdzono w działającej aplikacji:** kliknięcia „Kopiuj” i wklejenia do innej aplikacji, polecenia „Zapisz jako PNG” przez natywne okno dialogowe, skrótów klawiszowych edytora w natywnej powłoce, menu zasobnika, nagrywania nowego skrótu globalnego ani dodanych na końcu: narzędzia linii odręcznej i przełączania języka. Te ścieżki są objęte powyższymi testami automatycznymi, ale nie zostały potwierdzone ręcznie.
- **Zgodność edytora z eksportem:** w Chromium warstwę SVG zrasteryzowano w rozdzielczości obrazu i porównano z eksportem: 14 z 972 800 pikseli różni się o więcej niż 8/255 (antyaliasing).

## Strona promocyjna

`site/` zawiera statyczną stronę dla `https://krocon.de/products/screenshot-commander/` w sześciu językach. Nie wymaga kroku budowania; zob. [site/README.md](site/README.md).
