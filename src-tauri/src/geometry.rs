//! Pure coordinate math. Nothing in here touches the OS, so it is unit tested.
//!
//! Two coordinate systems matter:
//! * **image pixels** – physical pixels of a captured display or screenshot,
//! * **logical units** – what windows are sized in (points on macOS, DIPs on
//!   Windows). `logical = physical / scale_factor`.

use serde::Deserialize;

use crate::error::{AppError, AppResult, ErrorCode};

/// Selections smaller than this (in image pixels, per side) are treated as an
/// accidental click.
pub const MIN_SELECTION_PX: u32 = 4;

/// Selection as reported by the overlay, already converted to image pixels.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
pub struct SelectionRect {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PixelRect {
    pub x: u32,
    pub y: u32,
    pub width: u32,
    pub height: u32,
}

/// Snaps a selection to whole pixels, clamps it to the image and rejects
/// selections that are empty or too small to be intentional.
pub fn resolve_selection(
    selection: SelectionRect,
    image_width: u32,
    image_height: u32,
) -> AppResult<PixelRect> {
    let values = [selection.x, selection.y, selection.width, selection.height];
    if values.iter().any(|v| !v.is_finite()) {
        return Err(AppError::new(
            ErrorCode::SelectionTooSmall,
            "selection contains non-finite values",
        ));
    }

    let snap = |value: f64, max: u32| value.round().clamp(0.0, f64::from(max)) as u32;
    let left = snap(selection.x.min(selection.x + selection.width), image_width);
    let right = snap(selection.x.max(selection.x + selection.width), image_width);
    let top = snap(
        selection.y.min(selection.y + selection.height),
        image_height,
    );
    let bottom = snap(
        selection.y.max(selection.y + selection.height),
        image_height,
    );

    let width = right - left;
    let height = bottom - top;
    if width < MIN_SELECTION_PX || height < MIN_SELECTION_PX {
        return Err(AppError::new(
            ErrorCode::SelectionTooSmall,
            format!("selection of {width}x{height} px is too small"),
        ));
    }

    Ok(PixelRect {
        x: left,
        y: top,
        width,
        height,
    })
}

/// Space the editor needs around the screenshot, in logical units.
pub const EDITOR_TOOLBAR_HEIGHT: f64 = 52.0;
pub const EDITOR_PADDING: f64 = 24.0;
pub const EDITOR_MIN_WIDTH: f64 = 1040.0;
pub const EDITOR_MIN_HEIGHT: f64 = 440.0;

/// Logical inner size of the editor window so that the screenshot is shown at
/// its natural size (one image pixel per device pixel) whenever it fits.
pub fn editor_window_size(
    image_width: u32,
    image_height: u32,
    image_scale: f64,
    max_width: f64,
    max_height: f64,
) -> (f64, f64) {
    let scale = if image_scale.is_finite() && image_scale > 0.0 {
        image_scale
    } else {
        1.0
    };
    let wanted_width = f64::from(image_width) / scale + 2.0 * EDITOR_PADDING;
    let wanted_height =
        f64::from(image_height) / scale + EDITOR_TOOLBAR_HEIGHT + 2.0 * EDITOR_PADDING;

    let width = wanted_width.clamp(EDITOR_MIN_WIDTH, max_width.max(EDITOR_MIN_WIDTH));
    let height = wanted_height.clamp(EDITOR_MIN_HEIGHT, max_height.max(EDITOR_MIN_HEIGHT));
    (width.round(), height.round())
}

/// Origin and scale of a display as the capture library reports it.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct NativeOrigin {
    pub x: i32,
    pub y: i32,
    pub scale: f64,
}

/// Unit in which the capture library reports display origins.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum NativeUnit {
    /// Physical pixels (Windows).
    Physical,
    /// Global points; the windowing layer multiplies by the display's own
    /// scale factor (macOS).
    Points,
    /// Physical pixels divided by a global scale (Linux/X11).
    ScaledByNative,
}

/// Finds the window-system monitor (given by its physical origin and scale)
/// that corresponds to a display of the capture library. Monitors that are
/// already `taken` are skipped. Returns the index of the closest candidate.
pub fn match_display(
    native: NativeOrigin,
    unit: NativeUnit,
    candidates: &[(i32, i32, f64)],
    taken: &[bool],
) -> Option<usize> {
    let mut best: Option<(usize, f64)> = None;
    for (index, &(x, y, scale)) in candidates.iter().enumerate() {
        if taken.get(index).copied().unwrap_or(false) {
            continue;
        }
        let factor = match unit {
            NativeUnit::Physical => 1.0,
            NativeUnit::Points => scale,
            NativeUnit::ScaledByNative => native.scale,
        };
        let expected_x = f64::from(native.x) * factor;
        let expected_y = f64::from(native.y) * factor;
        let distance = (expected_x - f64::from(x)).abs() + (expected_y - f64::from(y)).abs();
        if best.is_none_or(|(_, best_distance)| distance < best_distance) {
            best = Some((index, distance));
        }
    }
    best.map(|(index, _)| index)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sel(x: f64, y: f64, width: f64, height: f64) -> SelectionRect {
        SelectionRect {
            x,
            y,
            width,
            height,
        }
    }

    #[test]
    fn selection_is_snapped_to_whole_pixels() {
        let rect = resolve_selection(sel(10.4, 20.6, 100.2, 50.0), 1000, 1000).unwrap();
        assert_eq!(
            rect,
            PixelRect {
                x: 10,
                y: 21,
                width: 101,
                height: 50
            }
        );
    }

    #[test]
    fn selection_is_clamped_to_the_image() {
        let rect = resolve_selection(sel(-50.0, -10.0, 400.0, 5000.0), 300, 200).unwrap();
        assert_eq!(
            rect,
            PixelRect {
                x: 0,
                y: 0,
                width: 300,
                height: 200
            }
        );
    }

    #[test]
    fn negative_extent_is_normalised() {
        let rect = resolve_selection(sel(200.0, 150.0, -100.0, -50.0), 1000, 1000).unwrap();
        assert_eq!(
            rect,
            PixelRect {
                x: 100,
                y: 100,
                width: 100,
                height: 50
            }
        );
    }

    #[test]
    fn tiny_and_empty_selections_are_rejected() {
        for selection in [
            sel(10.0, 10.0, 0.0, 0.0),
            sel(10.0, 10.0, 3.0, 300.0),
            sel(10.0, 10.0, 300.0, 2.0),
            sel(990.0, 990.0, 300.0, 300.0),
        ] {
            let result = resolve_selection(selection, 992, 992);
            assert_eq!(result.unwrap_err().code, ErrorCode::SelectionTooSmall);
        }
    }

    #[test]
    fn non_finite_selection_is_rejected() {
        let result = resolve_selection(sel(f64::NAN, 0.0, 100.0, 100.0), 500, 500);
        assert_eq!(result.unwrap_err().code, ErrorCode::SelectionTooSmall);
    }

    #[test]
    fn retina_screenshot_is_shown_at_logical_size() {
        // 2000x1200 physical pixels at 2x are 1000x600 logical units.
        let (width, height) = editor_window_size(2000, 1200, 2.0, 1600.0, 1000.0);
        assert_eq!(width, 1000.0 + 2.0 * EDITOR_PADDING);
        assert_eq!(height, 600.0 + EDITOR_TOOLBAR_HEIGHT + 2.0 * EDITOR_PADDING);
    }

    #[test]
    fn editor_window_respects_minimum_and_maximum() {
        let (width, height) = editor_window_size(40, 30, 1.0, 1600.0, 1000.0);
        assert_eq!((width, height), (EDITOR_MIN_WIDTH, EDITOR_MIN_HEIGHT));

        let (width, height) = editor_window_size(6000, 4000, 1.0, 1400.0, 850.0);
        assert_eq!((width, height), (1400.0, 850.0));
    }

    #[test]
    fn invalid_scale_falls_back_to_one() {
        let (width, _) = editor_window_size(1000, 100, 0.0, 2000.0, 2000.0);
        assert_eq!(width, 1000.0 + 2.0 * EDITOR_PADDING);
    }

    #[test]
    fn displays_match_across_units() {
        // macOS: a 2x built-in display at the origin, a 1x display to its left
        // at -1920 points. The windowing layer reports physical origins.
        let candidates = [(0, 0, 2.0), (-1920, 0, 1.0)];
        let left = NativeOrigin {
            x: -1920,
            y: 0,
            scale: 1.0,
        };
        let main = NativeOrigin {
            x: 0,
            y: 0,
            scale: 2.0,
        };
        assert_eq!(
            match_display(left, NativeUnit::Points, &candidates, &[false, false]),
            Some(1)
        );
        assert_eq!(
            match_display(main, NativeUnit::Points, &candidates, &[false, false]),
            Some(0)
        );

        // A 2x display to the right of a 1x primary: 1920 points become
        // 3840 physical units for the windowing layer.
        let candidates = [(0, 0, 1.0), (3840, 0, 2.0)];
        let right = NativeOrigin {
            x: 1920,
            y: 0,
            scale: 2.0,
        };
        assert_eq!(
            match_display(right, NativeUnit::Points, &candidates, &[false, false]),
            Some(1)
        );
    }

    #[test]
    fn taken_displays_are_skipped() {
        let candidates = [(0, 0, 1.0), (1920, 0, 1.0)];
        let native = NativeOrigin {
            x: 0,
            y: 0,
            scale: 1.0,
        };
        assert_eq!(
            match_display(native, NativeUnit::Physical, &candidates, &[true, false]),
            Some(1)
        );
        assert_eq!(
            match_display(native, NativeUnit::Physical, &candidates, &[true, true]),
            None
        );
    }
}
