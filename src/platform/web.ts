import type {
  ImageConverter,
  ImageConvertError,
  Result,
} from '../core/contracts';
import type { NormalizedConvertOptions } from '../core/options';
import type { ImageInput, ImageOutput } from '../core/types';

/**
 * Web implementation of ImageConverter using Canvas APIs.
 */
export const webImageConverter: ImageConverter = {
  async convert(
    input: ImageInput,
    options: NormalizedConvertOptions,
  ): Promise<Result<ImageOutput, ImageConvertError>> {
    try {
      const source = await decodeImage(input);

      const { width, height } = resolveOutputSize(source, options);

      const canvas =
        typeof OffscreenCanvas !== 'undefined'
          ? new OffscreenCanvas(width, height)
          : Object.assign(document.createElement('canvas'), {
              width,
              height,
            });

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return {
          ok: false,
          error: {
            type: 'EncodeFailed',
            message: 'Failed to acquire 2D rendering context',
          },
        };
      }

      ctx.drawImage(source, 0, 0, width, height);

      const blob = await canvasToBlob(canvas, options.format);
      const buffer = new Uint8Array(await blob.arrayBuffer());

      return {
        ok: true,
        value: {
          data: buffer,
          format: options.format,
        },
      };
    } catch (e) {
      return {
        ok: false,
        error: {
          type: 'EncodeFailed',
          message: `Unexpected error during Web image conversion: ${(e as Error).message}`,
        },
      };
    }
  },
};

/**
 * Represents an image that can be drawn to a canvas and exposes dimensions.
 */
type CanvasImage = (ImageBitmap | HTMLImageElement) & {
  width: number;
  height: number;
};

/**
 * Decode image input into a canvas-friendly source.
 *
 * Uses createImageBitmap when available, with an <img> fallback
 * for browsers that do not support it (e.g., older Safari).
 */
async function decodeImage(input: ImageInput): Promise<CanvasImage> {
  const blob = await toBlob(input);

  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(blob);
    } catch {
      // Fallback below
    }
  }

  return loadImageElement(blob);
}

/**
 * Convert input into a Blob so it can be decoded.
 */
async function toBlob(input: ImageInput): Promise<Blob> {
  if (typeof input.data === 'string') {
    const response = await fetch(input.data);
    return response.blob();
  }

  const safeBuffer = input.data.slice().buffer;
  return new Blob([safeBuffer]);
}

/**
 * Decode an image using an HTMLImageElement for environments without createImageBitmap.
 */
function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode image'));
    };
    img.src = url;
  });
}

/**
 * Resolve output image dimensions based on resize options.
 */
function resolveOutputSize(
  bitmap: CanvasImage,
  options: NormalizedConvertOptions,
): { width: number; height: number } {
  const resize = options.resize;

  if (!resize) {
    return {
      width: bitmap.width,
      height: bitmap.height,
    };
  }

  const { width, height, keepAspectRatio } = resize;

  if (keepAspectRatio) {
    if (width && !height) {
      return {
        width,
        height: Math.round((bitmap.height / bitmap.width) * width),
      };
    }

    if (height && !width) {
      return {
        width: Math.round((bitmap.width / bitmap.height) * height),
        height,
      };
    }
  }

  return {
    width: width ?? bitmap.width,
    height: height ?? bitmap.height,
  };
}

/**
 * Convert a canvas into a Blob with the specified format.
 */
function canvasToBlob(
  canvas: OffscreenCanvas | HTMLCanvasElement,
  format: ImageOutput['format'],
): Promise<Blob> {
  const mime =
    format === 'jpeg'
      ? 'image/jpeg'
      : format === 'png'
        ? 'image/png'
        : 'image/webp';

  if ('convertToBlob' in canvas) {
    return canvas.convertToBlob({ type: mime });
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('toBlob failed'));
        return;
      }
      resolve(blob);
    }, mime);
  });
}
