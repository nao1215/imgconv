import type { ImageInput } from '../../core/types';
import { webImageConverter } from '../web';

beforeAll(() => {
  // createImageBitmap mock
  (global as any).createImageBitmap = async () => ({
    width: 100,
    height: 50,
  });

  // OffscreenCanvas mock
  (global as any).OffscreenCanvas = class {
    width: number;
    height: number;
    constructor(width: number, height: number) {
      this.width = width;
      this.height = height;
    }
    getContext() {
      return {
        drawImage: jest.fn(),
      };
    }
    async convertToBlob() {
      return new Blob([new Uint8Array([1, 2, 3])], {
        type: 'image/png',
      });
    }
  };
});

test('webImageConverter converts image successfully', async () => {
  const input: ImageInput = {
    data: new Uint8Array([9, 9, 9]),
  };

  const result = await webImageConverter.convert(input, {
    format: 'png',
    stripMetadata: true,
  });

  expect(result.ok).toBe(true);

  if (result.ok) {
    expect(result.value.format).toBe('png');
    expect(result.value.data).toBeInstanceOf(Uint8Array);
    expect(result.value.data.length).toBeGreaterThan(0);
  }
});
