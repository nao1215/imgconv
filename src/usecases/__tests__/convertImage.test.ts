import type {
  ImageConverter,
  ImageConvertError,
  Result,
} from '../../core/contracts';
import type { ConvertOptions, ImageInput, ImageOutput } from '../../core/types';
import { convertImage } from '../convertImage';

describe('convertImage usecase', () => {
  const dummyInput: ImageInput = {
    data: new Uint8Array([1, 2, 3]),
  };

  const baseOptions: ConvertOptions = {
    format: 'png',
    stripMetadata: true,
  };

  test('returns success when converter succeeds', async () => {
    const output: ImageOutput = {
      data: new Uint8Array([9, 9, 9]),
      format: 'png',
    };

    const converter: ImageConverter = {
      async convert(): Promise<Result<ImageOutput, ImageConvertError>> {
        return { ok: true, value: output };
      },
    };

    const result = await convertImage(converter, dummyInput, baseOptions);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual(output);
    }
  });

  test('returns InvalidOptions error when resize is invalid', async () => {
    const converter: ImageConverter = {
      async convert() {
        throw new Error('should not be called');
      },
    };

    const invalidOptions: ConvertOptions = {
      ...baseOptions,
      resize: {
        keepAspectRatio: true,
      },
    };

    const result = await convertImage(converter, dummyInput, invalidOptions);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.type).toBe('InvalidOptions');
    }
  });

  test('propagates converter error as Result', async () => {
    const converter: ImageConverter = {
      async convert(): Promise<Result<ImageOutput, ImageConvertError>> {
        return {
          ok: false,
          error: {
            type: 'DecodeFailed',
            message: 'Failed to decode image',
          },
        };
      },
    };

    const result = await convertImage(converter, dummyInput, baseOptions);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.type).toBe('DecodeFailed');
    }
  });

  test('converts thrown exception into EncodeFailed Result', async () => {
    const converter: ImageConverter = {
      async convert(): Promise<any> {
        throw new Error('unexpected');
      },
    };

    const result = await convertImage(converter, dummyInput, baseOptions);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.type).toBe('EncodeFailed');
    }
  });
});
