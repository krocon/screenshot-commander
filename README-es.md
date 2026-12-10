[English](README.md) · [Deutsch](README-de.md) · [Français](README-fr.md) · **Español** · [Polski](README-pl.md) · [Русский](README-ru.md)

<p align="center">
  <img src="src-tauri/icons/128x128.png" width="96" height="96" alt="Icono de Screenshot Commander">
</p>

<h1 align="center">Screenshot Commander</h1>

<p align="center">
  <b>Pulsa un atajo, arrastra sobre una zona, anótala, cópiala como PNG –<br>
  y pégala en un chat de IA o en cualquier otra app. Para macOS, Windows y Linux.</b>
</p>

Screenshot Commander es una herramienta pequeña y rápida para hacer capturas de pantalla y anotarlas. Las notas de texto, los resaltados translúcidos, las flechas y las líneas a mano alzada siguen siendo objetos independientes que puedes seleccionar, mover y modificar hasta que copies o guardes la imagen. No es, a propósito, un editor de imágenes.

Creada con Tauri 2 (Rust) y Angular 22 (zoneless, signals, componentes standalone).

## Cómo funciona

1. Pulsa el **atajo** (por defecto `Ctrl+Shift+4`, consulta [Atajo global](#atajo-global)) o elige «Nueva captura» en el menú de la bandeja.
2. La pantalla se congela y se oscurece. **Arrastra sobre una zona**; se muestra su tamaño en píxeles. `Esc` o un clic derecho cancelan; un simple clic se ignora.
3. La zona se abre en el **editor**. Elige una herramienta y empieza.
4. **Copiar** pone la imagen terminada en el portapapeles como PNG. El editor sigue abierto.

Cerrar la ventana no cierra la app: sigue funcionando en la bandeja del sistema o en la barra de menús para que el atajo siga disponible. Para salir, usa el menú de la bandeja (en macOS también `⌘Q`).

### Herramientas

| Herramienta         | Tecla | Qué hace                                                                                                                          |
| ------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------- |
| Seleccionar         | `V`   | Haz clic en un objeto, arrástralo o modifícalo con sus tiradores. Haz doble clic en un texto para editarlo.                       |
| Texto               | `T`   | Haz clic para colocar un texto y escribe directamente. `Enter` empieza una línea nueva; `Esc` o un clic en otro sitio terminan.   |
| Marcador            | `H`   | Arrastra un rectángulo; por defecto, amarillo con una opacidad del 40 %.                                                          |
| Flecha              | `A`   | Arrastra desde la cola hasta la punta. `Shift` ajusta el ángulo en pasos de 45°. La cola y la punta tienen sus propios tiradores. |
| Línea a mano alzada | `P`   | Dibuja con el botón del ratón pulsado. La línea se suaviza; su grosor es ajustable (6 px por defecto).                            |

- **Colores** `1`–`4`: rojo `#F04438`, verde `#16A34A`, amarillo `#FACC15`, negro `#171717`. El color se aplica a la herramienta activa (y se recuerda para cada herramienta) o cambia el color del objeto seleccionado.
- El **tamaño del texto**, la **opacidad del marcador** y el **grosor de línea** aparecen en la barra de herramientas cuando son aplicables. Arrastrar una esquina de un texto cambia el tamaño de su letra.
- `Delete`/`Backspace` elimina el objeto seleccionado. `Esc` retrocede paso a paso (cancelar un arrastre → quitar la selección → herramienta Seleccionar).
- `⌘/Ctrl+Z` deshacer, `⇧⌘Z` o `Ctrl+Y` rehacer, `⌘/Ctrl+C` copiar, `⌘/Ctrl+S` guardar (diálogo nativo).
- Con una herramienta de dibujo, solo el objeto seleccionado en ese momento reacciona al ratón, así que los objetos existentes nunca estorban al dibujar uno nuevo encima.

**Capas:** los resaltados están siempre al fondo, las flechas y las líneas a mano alzada por encima y el texto arriba del todo; dentro de una capa, el objeto más reciente queda delante.

### Ajustes

El icono de controles deslizantes de la barra de herramientas: atajo global, carpeta para guardar, colores predeterminados de flecha, texto, marcador y línea a mano alzada, opacidad del marcador, grosor de la línea a mano alzada, idioma y «cerrar la ventana después de copiar». Cada cambio se aplica de inmediato. Los ajustes se guardan en `settings.json`, en la carpeta de configuración de la app.

### Atajo global

- **Windows, Linux (X11):** `Ctrl+Shift+4`.
- **macOS:** `⌘⇧4` pertenece a la captura de pantalla del sistema. Mientras ese atajo esté activo en Ajustes del Sistema, la app usa `⌃⇧4`. Si está desactivado allí (Teclado › Funciones rápidas de teclado › Capturas de pantalla), la app adopta `⌘⇧4` en el primer inicio. Si eliges un atajo que el propio macOS utiliza, la app te avisa.
- **Linux (Wayland):** allí las apps no pueden registrar atajos globales. En su lugar, añade un atajo para el comando `screenshot-commander --capture` en los ajustes de teclado de tu escritorio; la llamada se transmite a la instancia en ejecución.

Línea de comandos: `--capture` inicia una captura de inmediato; `--hidden` arranca en la bandeja, sin ventana.

### Idiomas

Alemán, inglés, español, francés, polaco y ruso. La app sigue el idioma del sistema y, si no lo tiene, usa el inglés; también puedes elegir el idioma en los ajustes.

## Plataformas

Siendo sinceros: **hasta ahora solo se ha ejecutado y comprobado en macOS.** Windows y Linux están implementados y compilan, pero todavía no se han iniciado en un sistema real.

| Plataforma    | Captura                                              | Selección de una zona              | Atajo                    | Portapapeles                            | Estado                                                                          |
| ------------- | ---------------------------------------------------- | ---------------------------------- | ------------------------ | --------------------------------------- | ------------------------------------------------------------------------------- |
| macOS 12+     | CoreGraphics (mediante `xcap`)                       | superposición propia por pantalla  | sí                       | `public.png` en el pasteboard           | **probado** en macOS 27.2, Apple Silicon, una pantalla Retina (2x)              |
| Windows 10/11 | GDI (mediante `xcap`)                                | superposición propia por monitor   | sí                       | `PNG` + `CF_DIBV5` (mediante `arboard`) | supera la comprobación de tipos para `x86_64-pc-windows-msvc`, **no ejecutado** |
| Linux X11     | XCB (mediante `xcap`)                                | superposición propia por monitor   | sí (grab de X11)         | `image/png` (mediante `arboard`)        | compilado en un contenedor Debian, las pruebas de Rust pasan, **no ejecutado**  |
| Linux Wayland | portal de escritorio XDG (`Screenshot`, interactivo) | la selección propia del escritorio | no, consulta `--capture` | protocolo data-control o XWayland       | compilado, **no ejecutado**; depende del portal y del compositor                |

En particular, no se ha probado: varios monitores, factores de escala mixtos, Windows con PPP al 125/150 %, GNOME y KDE en Wayland, ni gestores de ventanas X11 fuera de los escritorios habituales.

### Limitaciones conocidas

- **Selección por monitor.** Cada pantalla tiene su propia superposición; una selección no puede cruzar el borde entre monitores.
- **Permiso de macOS.** En la primera captura, macOS pide el permiso de «Grabación de pantalla». Después de concederlo hay que reiniciar la app. Sin el permiso, la app muestra una explicación con un botón que lleva a Ajustes del Sistema. Las compilaciones sin certificado de firma solo llevan una firma ad hoc: tras cada recompilación el permiso deja de ser válido (`tccutil reset ScreenCapture com.krocon.screenshot-commander` y, después, volver a permitirlo). Si el llavero del Mac contiene un certificado de firma, `npm run app:build` firma la app con él y el permiso se conserva tras recompilar.
- **macOS, API de captura obsoleta.** `xcap` usa `CGWindowListCreateImage`. Funciona en macOS 27, pero Apple la ha declarado obsoleta; pasar a ScreenCaptureKit sería el siguiente paso y solo afecta a `capture.rs`.
- **Perfil de color.** Los píxeles se toman tal cual y no se incrusta ningún perfil ICC. En pantallas de gama amplia, los colores pueden verse ligeramente distintos en otros programas. No se ha investigado.
- **Pantalla bloqueada o en reposo.** La app indica «No se encontró ninguna pantalla».
- **Wayland.** La selección y la captura las realiza el portal del escritorio, así que el aspecto y el manejo de ese paso dependen de GNOME/KDE. La captura del portal no incluye factor de escala; el editor usa el de su propia ventana. Que el portapapeles funcione sin XWayland depende de que el compositor ofrezca el protocolo data-control.
- **Bandeja en Linux.** El icono de la bandeja necesita compatibilidad con AppIndicator (una extensión en GNOME). Sin icono, volver a iniciar la app recupera la ventana.
- **Texto.** No hay ajuste de línea automático; «cambiar el tamaño del cuadro de texto» cambia el tamaño de la letra.
- **Las líneas a mano alzada** se pueden mover, cambiar de color y hacer más gruesas o más finas, pero no se les puede cambiar la forma.
- **La superposición sobre apps a pantalla completa y en otros Spaces (macOS)** está prevista, pero no se ha probado.

## Instalación

La **versión 0.1.0** está en la [página de releases de GitHub](https://github.com/krocon/screenshot-commander/releases). Es una primera publicación: hasta ahora solo se ha probado en macOS (véase [Plataformas](#plataformas)).

| Sistema | Requisitos | Paquete |
| --- | --- | --- |
| macOS | 12 Monterey o posterior, Apple Silicon o Intel | `.dmg` (universal) |
| Windows | 10 / 11 (x64) | `-setup.exe` (sin permisos de administrador) o `.msi` |
| Linux | x86_64, WebKitGTK 4.1, PipeWire – Ubuntu 24.04+, Debian 13+, Fedora 40+ | `.deb`, `.rpm`, `.AppImage` |

Los paquetes **no están firmados con un certificado de desarrollador**:

- **macOS:** hay que confirmar el primer inicio: clic derecho en la app → _Abrir_, o Ajustes del Sistema → Privacidad y seguridad → _Abrir igualmente_. Si macOS dice que la app «está dañada», quita la marca que puso la descarga: `xattr -dr com.apple.quarantine "/Applications/Screenshot Commander.app"`.
- **Windows:** SmartScreen muestra una advertencia: _Más información_ → _Ejecutar de todas formas_.

En la primera captura, macOS pide el permiso de «Grabación de pantalla»; después de actualizar la app hay que concederlo de nuevo (véase [Limitaciones conocidas](#limitaciones-conocidas)).

## Desarrollo

Requisitos: Node.js 22 o posterior, Rust 1.92 o posterior y los [requisitos previos de Tauri](https://tauri.app/start/prerequisites/) para tu plataforma.

En Linux, además (Debian/Ubuntu):

```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev libpipewire-0.3-dev libclang-dev clang pkg-config libxcb1-dev libxcb-randr0-dev libxcb-shm0-dev libwayland-dev libdbus-1-dev libgbm-dev libegl-dev
```

```bash
npm install
```

```bash
npm run dev
```

`npm run dev` inicia la app con recarga en caliente. Más comandos:

| Comando              | Para qué sirve                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------ |
| `npm start`          | Solo el frontend en el navegador (`http://localhost:4200`), con el backend de demostración |
| `npm test`           | Pruebas del frontend (Vitest mediante `ng test`)                                           |
| `npm run test:rust`  | Pruebas de Rust                                                                            |
| `npm run scripts:test` | Comprueba la versión, los scripts de publicación y la página promocional |
| `npm run site:test`  | Comprueba la página promocional de `site/`                                                 |
| `npm run site:shots` | Vuelve a generar las imágenes de la página promocional (necesita `npm start` y Chrome)     |
| `npm run app:build`  | Compilación de release con instaladores para la plataforma actual                          |

En el navegador, un backend de demostración proporciona una «captura» dibujada. `?overlay` muestra la superposición de selección, `?empty` el estado vacío, `?scale=1` simula una pantalla 1x y `?lang=fr` fuerza un idioma.

`npm run app:build` crea `.app`/`.dmg`, `.msi`/instalador NSIS o `.deb`/`.rpm`/AppImage en `src-tauri/target/release/bundle/`, según el sistema. En un Mac firma la app con un certificado del llavero si lo hay («Developer ID Application» o, si no, «Apple Development»); `APPLE_SIGNING_IDENTITY=-` lo desactiva. Sin certificado, y en las compilaciones de GitHub, la app solo recibe una firma ad hoc. `.github/workflows/build.yml` compila y ejecuta las pruebas en los tres sistemas.

Versiones publicadas: `.github/workflows/release.yml` compila los paquetes para los tres sistemas (macOS como app universal) y los adjunta a un borrador de release en GitHub. La versión, la lista de comprobación y la firma se describen en [docs/release.md](docs/release.md) (en inglés).

## Arquitectura

Angular se encarga de la interfaz, las herramientas y las anotaciones. Rust hace todo lo que toca el sistema operativo. Los webviews no tienen acceso al sistema de archivos, a una shell ni a plugins; solo a los comandos que se indican más abajo.

```text
src/app/
  core/backend/      Backend (frontera abstracta con la parte nativa), implementación Tauri y de demostración
  core/i18n/         todos los textos, un archivo por idioma
  core/shortcut/     grabación y visualización de atajos
  capture/           superposición de selección y sus cálculos de coordenadas
  editor/
    models/          tipos de anotación, geometría, maquetación del texto, paleta (funciones puras)
    services/        documento + deshacer/rehacer, estado de la interfaz, renderizador de exportación, medición de texto
    stage/           área de trabajo: captura + capa SVG + lógica del puntero
    toolbar/         barra de herramientas
  settings/          popover de ajustes
src-tauri/src/
  capture.rs         flujo: congelar → superposición → recortar → editor
  shell.rs           mostrar, ocultar y ajustar la ventana del editor
  shortcut.rs        atajo global (plugin oficial), Esc durante la selección
  clipboard.rs       datos de imagen al portapapeles
  imaging.rs         recorte, composición, PNG (puro, probado)
  geometry.rs        coordenadas, tamaño de ventana, asignación de monitores (puro, probado)
  settings.rs        cargar, comprobar y guardar los ajustes
  i18n.rs            los pocos textos nativos (menú de la bandeja, diálogos)
  platform/          todo lo específico del sistema operativo tras una única interfaz
  commands.rs        los comandos para el frontend
site/                la página promocional estática (seis idiomas)
```

**Captura.** Al pulsar el atajo se oculta la ventana del editor, después se captura cada pantalla y solo entonces aparecen las ventanas de superposición con la imagen congelada. Así, ni la superposición ni la app pueden acabar nunca en la captura. Las ventanas de superposición se preparan al arrancar y solo se muestran cuando su imagen está decodificada. La selección se convierte a píxeles de imagen a partir de los tamaños reales de la ventana y de la imagen, no mediante `devicePixelRatio`.

**Documento.** Las anotaciones son objetos inmutables con un id estable y en **coordenadas de píxeles de imagen**. Deshacer/rehacer guarda pasos con nombre (`add-arrow`, `move`, `recolor` …) como referencias a esos objetos, nunca la captura. Arrastrar y escribir se ejecutan como un «gesto»: vista previa sin historial y un único paso al final.

**Exportación.** La captura permanece como una capa ráster intacta en el proceso de Rust. Para copiar o guardar, el frontend dibuja solo las anotaciones en un canvas transparente del tamaño exacto de la captura y lo envía a Rust como PNG. Allí se mezcla sobre el original, se codifica como PNG y se escribe en el portapapeles o en un archivo. Las zonas sin anotaciones quedan idénticas bit a bit, y Rust rechaza una capa de otro tamaño. La capa SVG y la exportación dibujan a partir de las mismas funciones de geometría y maquetación; el renderizador de exportación solo recibe el documento, así que no tiene forma de dibujar tiradores de selección.

**Permisos.** `build.rs` declara los comandos de la app; `capabilities/main.json` y `capabilities/overlay.json` permiten a cada tipo de ventana solo los suyos. El único proceso externo es `open` (Ajustes del Sistema de macOS) con argumentos fijos.

## Pruebas

- **Frontend (169 pruebas):** modelo de datos, orden de capas, geometría (flecha, tiradores, trazo a mano alzada), maquetación del texto, colores y opacidad, deshacer/rehacer, conversión de coordenadas (incluidas Retina y la escala del 150 %), grabación de atajos, idiomas, renderizador de exportación, además de pruebas de integración del área de trabajo, el editor y la superposición (cambiar de herramienta; crear, editar y mover texto; dibujar y modificar resaltados, flechas y líneas a mano alzada; eliminar; deshacer/rehacer; exportación sin la interfaz del editor; mensajes de error).
- **Rust (46 pruebas en macOS, 41 de ellas independientes de la plataforma):** comprobación y acotación de una selección, recorte, composición alfa, ida y vuelta de PNG y tamaño de imagen, exportación con y sin capa de anotaciones, ajustes, idiomas, validación de atajos, detección de conflictos con los atajos del sistema de macOS, escritura de PNG en un pasteboard (privado).
- **Comprobado en la app en ejecución en macOS:** inicio, captura, superposición que cubre toda la pantalla, selección, editor con la zona correcta, dibujo de resaltados y flechas, cancelación con `Esc`, cierre de la ventana (sigue funcionando en la bandeja), comportamiento sin permiso y con la pantalla bloqueada, modo de desarrollo (`npm run dev`).
- **Aún sin comprobar en la app en ejecución:** hacer clic en «Copiar» y pegar en otra aplicación, «Guardar» mediante el diálogo nativo, los atajos de teclado del editor en el contenedor nativo, el menú de la bandeja, la grabación de un nuevo atajo global, y la herramienta de mano alzada y el cambio de idioma, que se añadieron al final. Estos casos están cubiertos por las pruebas automáticas anteriores, pero no se han confirmado a mano.
- **El editor coincide con la exportación:** en Chromium se rasterizó la capa SVG a la resolución de la imagen y se comparó con la exportación: 14 de 972 800 píxeles difieren en más de 8/255 (suavizado de bordes).

## Página promocional

`site/` contiene la página estática de `https://krocon.de/products/screenshot-commander/` en seis idiomas. No tiene paso de compilación; consulta [site/README.md](site/README.md).
