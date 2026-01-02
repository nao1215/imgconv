declare module 'expo-image-manipulator' {
  export enum SaveFormat {
    JPEG = 'jpeg',
    PNG = 'png',
    WEBP = 'webp',
  }

  export type Action = {
    resize?: {
      width?: number;
      height?: number;
    };
  };

  export type ManipulateOptions = {
    compress?: number;
    format?: SaveFormat;
    base64?: boolean;
  };

  export type ManipulateResult = {
    uri: string;
    width: number;
    height: number;
    base64?: string;
  };

  export function manipulateAsync(
    uri: string,
    actions: Action[],
    options?: ManipulateOptions,
  ): Promise<ManipulateResult>;
}
