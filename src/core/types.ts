/**
 * Supported output image formats.
 *
 * These formats must be supported by all platform implementations
 * (Web / Android). If a platform cannot support a format, it should
 * fail explicitly rather than silently fallback.
 */
export type ImageFormat = 'jpeg' | 'png' | 'webp';

/**
 * Resize options for image conversion.
 *
 * If only one of width or height is specified and keepAspectRatio is true,
 * the other dimension should be calculated automatically by the platform
 * implementation.
 */
export interface ResizeOptions {
  /**
   * Target width in pixels.
   */
  width?: number;

  /**
   * Target height in pixels.
   */
  height?: number;

  /**
   * Whether to preserve the original aspect ratio.
   */
  keepAspectRatio: boolean;
}

/**
 * Options that control how an image is converted.
 *
 * This interface represents *intent*, not implementation details.
 * Platform-specific behaviors (Canvas, native codecs, etc.) must not
 * leak into this layer.
 */
export interface ConvertOptions {
  /**
   * Resize configuration.
   *
   * If omitted, the image size should remain unchanged.
   */
  resize?: ResizeOptions;

  /**
   * Output image format.
   */
  format: ImageFormat;

  /**
   * Whether to strip metadata from the image.
   *
   * This includes EXIF, GPS information, ICC profiles, and other
   * non-pixel data. From a security and privacy perspective, this
   * should default to true at the UI level.
   */
  stripMetadata: boolean;
}

/**
 * Input image representation passed from the UI layer.
 *
 * The actual meaning of `data` depends on the platform:
 * - Web: Blob URL, Object URL, or raw binary
 * - Android: File URI or raw binary
 *
 * Core logic must not assume any specific representation.
 */
export interface ImageInput {
  /**
   * Image source data.
   *
   * Either a binary buffer or a platform-specific URI.
   */
  data: Uint8Array | string;
}

/**
 * Result of an image conversion.
 *
 * The output is always represented as binary data, regardless of platform.
 */
export interface ImageOutput {
  /**
   * Converted image binary data.
   */
  data: Uint8Array;

  /**
   * Output image format.
   */
  format: ImageFormat;
}
