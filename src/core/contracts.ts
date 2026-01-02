import type { NormalizedConvertOptions } from './options';
import type { ImageInput, ImageOutput } from './types';

/**
 * Result type representing either a successful value or a failure.
 *
 * This type is used instead of exceptions to make all failure paths
 * explicit and type-safe.
 */
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

/**
 * Errors that can occur during image conversion.
 *
 * These errors are recoverable and must be handled by the caller.
 * No implementation should throw exceptions across this boundary.
 */
export type ImageConvertError =
  | {
      type: 'InvalidOptions';
      message: string;
    }
  | {
      type: 'UnsupportedFormat';
      format: string;
    }
  | {
      type: 'DecodeFailed';
      message: string;
    }
  | {
      type: 'EncodeFailed';
      message: string;
    };

/**
 * Contract for platform-specific image converters.
 *
 * Implementations may use platform-native APIs internally, but must
 * not leak platform-specific errors or exceptions outside this interface.
 *
 * All failures must be returned as {@link Result} values.
 */
export interface ImageConverter {
  /**
   * Convert an image using normalized conversion options.
   *
   * This method must never throw.
   *
   * @param input - Input image data or URI.
   * @param options - Normalized conversion options.
   * @returns A {@link Result} containing either the converted image
   *          or a recoverable conversion error.
   */
  convert(
    input: ImageInput,
    options: NormalizedConvertOptions,
  ): Promise<Result<ImageOutput, ImageConvertError>>;
}
