//! Pixel work: cropping, compositing the annotation layer and PNG encoding.
//!
//! The screenshot stays an untouched raster layer for the whole editing
//! session. Only on export is the annotation layer (rendered by the frontend
//! at the screenshot's exact pixel size) blended on top of a copy.

use image::{ImageFormat, RgbaImage, imageops};

use crate::error::{AppError, AppResult, ErrorCode};
use crate::geometry::PixelRect;

/// Copies `rect` out of `source`. The rectangle must lie inside the image.
pub fn crop(source: &RgbaImage, rect: PixelRect) -> RgbaImage {
    imageops::crop_imm(source, rect.x, rect.y, rect.width, rect.height).to_image()
}

/// Screen content has no transparency; some capture paths still report
/// arbitrary alpha values.
pub fn make_opaque(image: &mut RgbaImage) {
    for pixel in image.as_chunks_mut::<4>().0 {
        pixel[3] = 255;
    }
}

/// Blends the annotation layer (a PNG with straight alpha) over the
/// screenshot and returns the result. Both layers must have identical pixel
/// dimensions, which guarantees the export matches the captured region.
pub fn composite(base: &RgbaImage, overlay_png: &[u8]) -> AppResult<RgbaImage> {
    let overlay = image::load_from_memory_with_format(overlay_png, ImageFormat::Png)
        .map_err(|e| {
            AppError::new(
                ErrorCode::RenderFailed,
                format!("annotation layer is not a valid PNG: {e}"),
            )
        })?
        .into_rgba8();

    if overlay.dimensions() != base.dimensions() {
        return Err(AppError::new(
            ErrorCode::RenderFailed,
            format!(
                "annotation layer is {}x{} px but the screenshot is {}x{} px",
                overlay.width(),
                overlay.height(),
                base.width(),
                base.height()
            ),
        ));
    }

    let mut result = base.clone();
    blend_over(&mut result, &overlay);
    Ok(result)
}

/// Source-over blending of a straight-alpha layer onto an opaque image.
pub fn blend_over(base: &mut RgbaImage, overlay: &RgbaImage) {
    debug_assert_eq!(base.dimensions(), overlay.dimensions());
    let pixels = base.as_chunks_mut::<4>().0.iter_mut();
    for (dst, src) in pixels.zip(overlay.as_chunks::<4>().0) {
        let alpha = u32::from(src[3]);
        match alpha {
            0 => {}
            255 => {
                dst[..3].copy_from_slice(&src[..3]);
                dst[3] = 255;
            }
            _ => {
                let inverse = 255 - alpha;
                for channel in 0..3 {
                    let blended =
                        u32::from(src[channel]) * alpha + u32::from(dst[channel]) * inverse;
                    dst[channel] = ((blended + 127) / 255) as u8;
                }
                dst[3] = 255;
            }
        }
    }
}

/// Pixel density to embed in exported PNGs. macOS tools expect screenshots of
/// HiDPI displays to carry their density (144 dpi at 2x) so they are shown at
/// their logical size; other platforms use plain pixels.
pub fn pixels_per_meter(scale_factor: f64) -> Option<u32> {
    if cfg!(target_os = "macos") && scale_factor.is_finite() && scale_factor > 1.0 {
        Some((72.0 * scale_factor / 0.0254).round() as u32)
    } else {
        None
    }
}

/// Encodes a lossless 8-bit RGB PNG. Alpha is dropped because screenshots are
/// opaque; this keeps files small and avoids apps mishandling transparency.
pub fn encode_png(image: &RgbaImage, pixels_per_meter: Option<u32>) -> AppResult<Vec<u8>> {
    let (width, height) = image.dimensions();
    if width == 0 || height == 0 {
        return Err(AppError::new(ErrorCode::RenderFailed, "image is empty"));
    }

    let mut rgb = Vec::with_capacity(width as usize * height as usize * 3);
    for pixel in image.as_chunks::<4>().0 {
        rgb.extend_from_slice(&pixel[..3]);
    }

    let render_error = |e: png::EncodingError| {
        AppError::new(ErrorCode::RenderFailed, format!("PNG encoding failed: {e}"))
    };

    let mut output = Vec::with_capacity(rgb.len() / 4);
    {
        let mut encoder = png::Encoder::new(&mut output, width, height);
        encoder.set_color(png::ColorType::Rgb);
        encoder.set_depth(png::BitDepth::Eight);
        encoder.set_compression(png::Compression::Fast);
        if let Some(density) = pixels_per_meter {
            encoder.set_pixel_dims(Some(png::PixelDimensions {
                xppu: density,
                yppu: density,
                unit: png::Unit::Meter,
            }));
        }
        let mut writer = encoder.write_header().map_err(render_error)?;
        writer.write_image_data(&rgb).map_err(render_error)?;
        writer.finish().map_err(render_error)?;
    }
    Ok(output)
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::{Rgba, codecs::png::PngEncoder};

    fn gradient(width: u32, height: u32) -> RgbaImage {
        RgbaImage::from_fn(width, height, |x, y| {
            Rgba([
                (x * 7 % 256) as u8,
                (y * 13 % 256) as u8,
                ((x + y) % 256) as u8,
                255,
            ])
        })
    }

    fn overlay_png(overlay: &RgbaImage) -> Vec<u8> {
        let mut bytes = Vec::new();
        overlay
            .write_with_encoder(PngEncoder::new(&mut bytes))
            .unwrap();
        bytes
    }

    #[test]
    fn crop_returns_exactly_the_selected_pixels() {
        let source = gradient(64, 48);
        let cropped = crop(
            &source,
            PixelRect {
                x: 10,
                y: 5,
                width: 20,
                height: 12,
            },
        );
        assert_eq!(cropped.dimensions(), (20, 12));
        assert_eq!(cropped.get_pixel(0, 0), source.get_pixel(10, 5));
        assert_eq!(cropped.get_pixel(19, 11), source.get_pixel(29, 16));
    }

    #[test]
    fn transparent_overlay_leaves_the_screenshot_untouched() {
        let base = gradient(40, 30);
        let overlay = RgbaImage::new(40, 30);
        let result = composite(&base, &overlay_png(&overlay)).unwrap();
        assert_eq!(result, base);
    }

    #[test]
    fn opaque_overlay_pixels_replace_the_screenshot() {
        let base = gradient(8, 8);
        let mut overlay = RgbaImage::new(8, 8);
        overlay.put_pixel(3, 4, Rgba([240, 68, 56, 255]));
        let result = composite(&base, &overlay_png(&overlay)).unwrap();
        assert_eq!(result.get_pixel(3, 4), &Rgba([240, 68, 56, 255]));
        assert_eq!(result.get_pixel(2, 4), base.get_pixel(2, 4));
    }

    #[test]
    fn translucent_overlay_keeps_the_screenshot_visible() {
        let base = RgbaImage::from_pixel(4, 4, Rgba([255, 255, 255, 255]));
        // Yellow marker at 40 % opacity: 102 / 255.
        let overlay = RgbaImage::from_pixel(4, 4, Rgba([250, 204, 21, 102]));
        let result = composite(&base, &overlay_png(&overlay)).unwrap();
        let pixel = result.get_pixel(1, 1).0;
        // 0.4 * marker + 0.6 * white
        assert_eq!(pixel, [253, 235, 161, 255]);

        let dark = RgbaImage::from_pixel(4, 4, Rgba([0, 0, 0, 255]));
        let result = composite(&dark, &overlay_png(&overlay)).unwrap();
        assert_eq!(result.get_pixel(1, 1).0, [100, 82, 8, 255]);
    }

    #[test]
    fn overlay_with_different_size_is_rejected() {
        let base = gradient(40, 30);
        let overlay = RgbaImage::new(41, 30);
        let error = composite(&base, &overlay_png(&overlay)).unwrap_err();
        assert_eq!(error.code, ErrorCode::RenderFailed);
    }

    #[test]
    fn garbage_overlay_is_rejected() {
        let base = gradient(4, 4);
        let error = composite(&base, b"definitely not a png").unwrap_err();
        assert_eq!(error.code, ErrorCode::RenderFailed);
    }

    #[test]
    fn png_roundtrip_is_lossless_and_keeps_dimensions() {
        let source = gradient(123, 77);
        let png = encode_png(&source, None).unwrap();
        assert_eq!(&png[..8], b"\x89PNG\r\n\x1a\n");
        let decoded = image::load_from_memory_with_format(&png, ImageFormat::Png)
            .unwrap()
            .into_rgba8();
        assert_eq!(decoded, source);
    }

    #[test]
    fn pixel_density_is_embedded_when_requested() {
        let source = gradient(10, 10);
        let png = encode_png(&source, Some(5669)).unwrap();
        let decoder = png::Decoder::new(std::io::Cursor::new(png));
        let reader = decoder.read_info().unwrap();
        let dims = reader.info().pixel_dims.unwrap();
        assert_eq!((dims.xppu, dims.yppu), (5669, 5669));
        assert!(matches!(dims.unit, png::Unit::Meter));
    }

    #[test]
    fn empty_image_cannot_be_encoded() {
        let error = encode_png(&RgbaImage::new(0, 0), None).unwrap_err();
        assert_eq!(error.code, ErrorCode::RenderFailed);
    }

    #[test]
    fn make_opaque_forces_full_alpha() {
        let mut image = RgbaImage::from_pixel(3, 3, Rgba([1, 2, 3, 0]));
        make_opaque(&mut image);
        assert!(image.pixels().all(|p| p.0 == [1, 2, 3, 255]));
    }
}
