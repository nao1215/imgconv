import type {
  ImageConverter,
  ImageConvertError,
  Result,
} from '../core/contracts';
import type { NormalizedConvertOptions } from '../core/options';
import type { ImageInput, ImageOutput } from '../core/types';

import * as FileSystem from 'expo-file-system/legacy';

type ManipulatorModule = typeof import('expo-image-manipulator');

/**
 * Android implementation of ImageConverter using expo-image-manipulator.
 *
 * If expo-image-manipulator is not installed, conversion will return
 * an EncodeFailed error with guidance.
 */
export const androidImageConverter: ImageConverter = {
  async convert(
    input: ImageInput,
    options: NormalizedConvertOptions,
  ): Promise<Result<ImageOutput, ImageConvertError>> {
    try {
      const manipulator = await loadManipulator();
      if (!manipulator) {
        return {
          ok: false,
          error: {
            type: 'EncodeFailed',
            message:
              'expo-image-manipulator is not installed. Please add it to use Android conversion.',
          },
        };
      }

      const sourceUri = await materializeInput(input);
      const actions = buildActions(options);

      const result = await manipulator.manipulateAsync(sourceUri, actions, {
        format: toManipulatorFormat(options.format, manipulator),
        base64: true,
      });

      const base64 =
        result.base64 ??
        (await FileSystem.readAsStringAsync(result.uri, {
          encoding: FileSystem.EncodingType.Base64,
        }));

      const buffer = base64ToUint8Array(base64);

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
          message: `Android conversion failed: ${(e as Error).message}`,
        },
      };
    }
  },
};

async function loadManipulator(): Promise<ManipulatorModule | null> {
  try {
    const mod = await import('expo-image-manipulator');
    return (mod as unknown as { default?: ManipulatorModule }).default ?? mod;
  } catch {
    const injected = (
      globalThis as { __expoImageManipulatorMock?: ManipulatorModule }
    ).__expoImageManipulatorMock;
    if (injected) return injected;
    return null;
  }
}

/**
 * Normalize ImageInput into a local URI that manipulator can read.
 *
 * - Remote HTTP(S) URLs are downloaded to cache.
 * - File/content URIs are passed through.
 * - Binary buffers are written to a temp file.
 */
async function materializeInput(input: ImageInput): Promise<string> {
  if (typeof input.data === 'string') {
    const uri = input.data;
    if (uri.startsWith('http')) {
      const fileUri = `${FileSystem.cacheDirectory ?? ''}imgconv-${Date.now()}.img`;
      const result = await FileSystem.downloadAsync(uri, fileUri);
      return result.uri;
    }
    return uri;
  }

  const base64 = toBase64(input.data);
  const fileUri = `${FileSystem.cacheDirectory ?? ''}imgconv-${Date.now()}.img`;
  await FileSystem.writeAsStringAsync(fileUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return fileUri;
}

/**
 * Build manipulator actions from normalized options.
 */
function buildActions(
  options: NormalizedConvertOptions,
): Parameters<ManipulatorModule['manipulateAsync']>[1] {
  const actions: Parameters<ManipulatorModule['manipulateAsync']>[1] = [];
  const resize = options.resize;
  if (resize) {
    actions.push({
      resize: {
        width: resize.width,
        height: resize.height,
      },
    });
  }
  return actions;
}

/**
 * Map core ImageFormat to expo-image-manipulator SaveFormat.
 */
function toManipulatorFormat(
  format: ImageOutput['format'],
  manipulator: ManipulatorModule,
) {
  if (format === 'jpeg') return manipulator.SaveFormat.JPEG;
  if (format === 'png') return manipulator.SaveFormat.PNG;
  return manipulator.SaveFormat.WEBP;
}

/**
 * Convert base64 string to Uint8Array.
 */
function base64ToUint8Array(base64: string): Uint8Array {
  if (typeof atob === 'function') {
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }

  throw new Error('Base64 decoding not supported in this environment');
}

/**
 * Convert Uint8Array to base64 string.
 */
function toBase64(data: Uint8Array): string {
  if (typeof btoa === 'function') {
    let binary = '';
    for (let i = 0; i < data.length; i++) {
      binary += String.fromCharCode(data[i]);
    }
    return btoa(binary);
  }

  if (typeof Buffer !== 'undefined') {
    return Buffer.from(data).toString('base64');
  }

  throw new Error('Base64 encoding not supported in this environment');
}
