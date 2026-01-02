import type {
  ImageConverter,
  ImageConvertError,
  Result,
} from '../core/contracts';
import { normalizeConvertOptions } from '../core/options';
import type { ConvertOptions, ImageInput, ImageOutput } from '../core/types';

/**
 * Convert an image using the given converter implementation.
 *
 * This use case is responsible for:
 * - Normalizing user-provided options
 * - Performing minimal, cross-platform validation
 * - Delegating the actual conversion to a platform-specific converter
 *
 * This function must never throw.
 */
export async function convertImage(
  converter: ImageConverter,
  input: ImageInput,
  options: ConvertOptions,
): Promise<Result<ImageOutput, ImageConvertError>> {
  const normalized = normalizeConvertOptions(options);
  const validationError = validateOptions(normalized);
  if (validationError) {
    return {
      ok: false,
      error: validationError,
    };
  }

  try {
    return await converter.convert(input, normalized);
  } catch {
    return {
      ok: false,
      error: {
        type: 'EncodeFailed',
        message: 'Unexpected error during image conversion',
      },
    };
  }
}

/**
 * Perform minimal validation on normalized options.
 *
 * This function intentionally avoids platform-specific rules.
 */
function validateOptions(
  options: ReturnType<typeof normalizeConvertOptions>,
): ImageConvertError | null {
  const resize = options.resize;

  if (resize) {
    const hasWidth = typeof resize.width === 'number';
    const hasHeight = typeof resize.height === 'number';

    if (!hasWidth && !hasHeight) {
      return {
        type: 'InvalidOptions',
        message: 'Either width or height must be specified for resize',
      };
    }
  }

  return null;
}
