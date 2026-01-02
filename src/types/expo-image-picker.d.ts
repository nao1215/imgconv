declare module 'expo-image-picker' {
  export enum MediaTypeOptions {
    All = 'All',
    Videos = 'Videos',
    Images = 'Images',
  }

  export type PermissionResponse = {
    granted: boolean;
    canAskAgain: boolean;
    expires: string;
    status: 'undetermined' | 'granted' | 'denied';
  };

  export type ImagePickerAsset = {
    uri: string;
    width: number;
    height: number;
    fileSize?: number;
    type?: string;
  };

  export type ImagePickerResult =
    | { canceled: true }
    | { canceled: false; assets: ImagePickerAsset[] };

  export function requestMediaLibraryPermissionsAsync(): Promise<PermissionResponse>;
  export function launchImageLibraryAsync(options: {
    mediaTypes?: MediaTypeOptions;
    quality?: number;
    base64?: boolean;
  }): Promise<ImagePickerResult>;
}
