// app/index.tsx
import { Platform } from 'react-native';

import { ConvertPage as AndroidConvertPage } from '@/src/ui/android/ConvertPage';
import { ConvertPage as WebConvertPage } from '@/src/ui/web/ConvertPage';

export default function Page() {
  if (Platform.OS === 'android') {
    return <AndroidConvertPage />;
  }

  return <WebConvertPage />;
}
