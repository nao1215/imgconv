import { ConvertOptions, ResizeOptions } from './types';

/**
 * Normalized resize options.
 *
 * All optional values are resolved into a consistent shape
 * so that platform implementations do not need to guess.
 */
export interface NormalizedResizeOptions {
  width?: number;
  height?: number;
  keepAspectRatio: boolean;
}

/**
 * Normalized convert options.
 *
 * This is the canonical form used internally by the application.
 */
export interface NormalizedConvertOptions {
  resize?: NormalizedResizeOptions;
  format: ConvertOptions['format'];
  stripMetadata: boolean;
}

/**
 * Apply defaults and normalize user-provided convert options.
 *
 * This function performs structural normalization only.
 * It does NOT validate whether the options are logically valid
 * (e.g. incompatible resize constraints).
 *
 * Invalid or unsupported option combinations must be handled
 * at the use case or platform boundary, not here.
 *
 * This function is guaranteed to return a normalized result
 * and must never throw.
 */
export function normalizeConvertOptions(
  options: ConvertOptions,
): NormalizedConvertOptions {
  return {
    format: options.format,
    stripMetadata: options.stripMetadata,
    resize: options.resize ? normalizeResizeOptions(options.resize) : undefined,
  };
}

/**
 * Normalize resize options into a consistent internal representation.
 *
 * This function applies default values and ensures that optional fields
 * are explicitly defined so that platform implementations do not need
 * to infer intent.
 *
 * Design notes:
 * - This function does NOT validate logical correctness (e.g. width/height combinations).
 * - Platform-specific behaviors must not be introduced here.
 * - The returned object is safe to be consumed by any platform implementation.
 *
 * @param resize - Raw resize options provided by the UI layer.
 * @returns Normalized resize options with defaults applied.
 */
function normalizeResizeOptions(
  resize: ResizeOptions,
): NormalizedResizeOptions {
  return {
    width: resize.width,
    height: resize.height,
    keepAspectRatio: resize.keepAspectRatio ?? true,
  };
}
