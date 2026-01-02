import type { ImageInput } from '@/src/core/types';
import { androidImageConverter } from '../android';

const mockManipulator = {
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
  manipulateAsync: jest.fn(async () => ({
    uri: 'file://output.png',
    width: 100,
    height: 50,
    base64: 'AQID', // base64 for [1,2,3]
  })),
};

jest.mock(
  'expo-image-manipulator',
  () => ({
    __esModule: true,
    default: mockManipulator,
    ...mockManipulator,
  }),
  { virtual: true },
);

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file://cache/',
  downloadAsync: jest.fn(async (_uri: string, dest: string) => ({ uri: dest })),
  writeAsStringAsync: jest.fn(async () => {}),
  readAsStringAsync: jest.fn(async () => 'AQID'),
  EncodingType: { Base64: 'base64' },
}));

describe('androidImageConverter', () => {
  it('converts Uint8Array input successfully when manipulator is available', async () => {
    (global as any).__expoImageManipulatorMock = mockManipulator;
    const input: ImageInput = { data: new Uint8Array([9, 9, 9]) };

    const result = await androidImageConverter.convert(input, {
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
});
