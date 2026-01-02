import type { ConvertOptions } from '@/src/core/types';
import { androidImageConverter } from '@/src/platform/android';
import { convertImage } from '@/src/usecases/convertImage';
import { Button } from '@/src/ui/components/Button';
import { SegmentedControl } from '@/src/ui/components/SegmentedControl';
import {
  launchImageLibraryAsync,
  MediaTypeOptions,
  requestMediaLibraryPermissionsAsync,
} from 'expo-image-picker';
import { useCallback, useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

type ScreenState =
  | { type: 'idle' }
  | { type: 'picking' }
  | { type: 'converting' }
  | { type: 'success' }
  | { type: 'error'; message: string };

type SizePreset = 'original' | 'long-1200' | 'long-800' | 'thumb-400';

/**
 * Android UI for image selection, conversion, and preview.
 *
 * Requires expo-image-picker to be installed in the project.
 */
export function ConvertPage() {
  const [state, setState] = useState<ScreenState>({ type: 'idle' });
  const [selectedUri, setSelectedUri] = useState<string | null>(null);
  const [convertedUri, setConvertedUri] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [format, setFormat] = useState<ConvertOptions['format']>('png');
  const [sizePreset, setSizePreset] = useState<SizePreset>('original');

  const statusText = useMemo(() => {
    if (state.type === 'picking') return '画像を選択中…';
    if (state.type === 'converting') return '変換中…';
    if (state.type === 'success') return '変換が完了しました';
    if (state.type === 'error') return `エラー: ${state.message}`;
    return '画像を選択して変換してください';
  }, [state]);

  const pickImage = useCallback(async () => {
    setState({ type: 'picking' });
    setConvertedUri(null);
    setErrorDetail(null);

    const permission = await requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setState({
        type: 'error',
        message: 'フォトライブラリの許可が必要です。',
      });
      return;
    }

    const result = await launchImageLibraryAsync({
      mediaTypes: MediaTypeOptions.Images,
      quality: 1,
      base64: false,
    });

    if (result.canceled || !result.assets?.length) {
      setState({ type: 'idle' });
      return;
    }

    setSelectedUri(result.assets[0].uri);
    setState({ type: 'idle' });
  }, []);

  const onConvert = useCallback(async () => {
    if (!selectedUri) {
      setState({ type: 'error', message: '画像が選択されていません' });
      return;
    }

    setState({ type: 'converting' });
    setErrorDetail(null);

    try {
      const result = await convertImage(
        androidImageConverter,
        { data: selectedUri },
        {
          format,
          stripMetadata: true,
          resize: presetToResize(sizePreset),
        },
      );

      if (!result.ok) {
        setState({ type: 'error', message: result.error.type });
        setErrorDetail(
          'message' in result.error ? (result.error.message ?? null) : null,
        );
        return;
      }

      const base64 = bufferToBase64(result.value.data);
      setConvertedUri(`data:image/${result.value.format};base64,${base64}`);
      setState({ type: 'success' });
    } catch (e) {
      setState({
        type: 'error',
        message: 'UnexpectedError',
      });
      setErrorDetail((e as Error).message);
    }
  }, [selectedUri, format, sizePreset]);

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <Text style={styles.title}>imgconv (Android)</Text>
      <Text style={styles.subtitle}>
        画像を選択して変換します。内部で Android コンバーターを使用します。
      </Text>

      <View style={styles.actions}>
        <Button label="画像を選択" onPress={pickImage} />
        <Button
          label="選択した画像を変換"
          onPress={onConvert}
          disabled={!selectedUri || state.type === 'converting'}
        />
      </View>

      <Text style={styles.status}>{statusText}</Text>
      {errorDetail ? <Text style={styles.error}>{errorDetail}</Text> : null}

      <View style={styles.controlRow}>
        <View style={styles.controlGroup}>
          <Text style={styles.label}>形式</Text>
          <SegmentedControl
            options={[
              { value: 'png', label: 'PNG' },
              { value: 'jpeg', label: 'JPEG' },
              { value: 'webp', label: 'WEBP' },
            ]}
            value={format}
            onChange={(val) => setFormat(val as ConvertOptions['format'])}
          />
        </View>

        <View style={styles.controlGroup}>
          <Text style={styles.label}>リサイズ</Text>
          <SegmentedControl
            options={[
              { value: 'original', label: '元サイズ' },
              { value: 'long-1200', label: '長辺1200px' },
              { value: 'long-800', label: '長辺800px' },
              { value: 'thumb-400', label: 'サムネ400px' },
            ]}
            value={sizePreset}
            onChange={(val) => setSizePreset(val as SizePreset)}
          />
        </View>
      </View>

      <View style={styles.previewRow}>
        <View style={styles.previewCard}>
          <Text style={styles.previewLabel}>選択中の画像</Text>
          {selectedUri ? (
            <Image
              source={{ uri: selectedUri }}
              resizeMode="contain"
              style={styles.previewImage}
            />
          ) : (
            <Text style={styles.placeholder}>未選択</Text>
          )}
        </View>

        <View style={styles.previewCard}>
          <Text style={styles.previewLabel}>変換後 ({format ?? 'png'})</Text>
          {convertedUri ? (
            <Image
              source={{ uri: convertedUri }}
              resizeMode="contain"
              style={styles.previewImage}
            />
          ) : (
            <Text style={styles.placeholder}>まだ変換されていません</Text>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

function bufferToBase64(data: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(data).toString('base64');
  }

  let binary = '';
  data.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  if (typeof btoa === 'function') return btoa(binary);
  throw new Error('Base64 encoding not supported');
}

function presetToResize(preset: SizePreset) {
  if (preset === 'original') return undefined;
  if (preset === 'long-1200') return { width: 1200, keepAspectRatio: true };
  if (preset === 'long-800') return { width: 800, keepAspectRatio: true };
  return { width: 400, keepAspectRatio: true };
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#f6f8fb',
  },
  container: {
    padding: 16,
    gap: 12,
    backgroundColor: '#f6f8fb',
    minHeight: '100%',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: '#333',
  },
  controlRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  controlGroup: {
    flex: 1,
    minWidth: 200,
    gap: 6,
  },
  label: {
    fontWeight: '700',
    color: '#333',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1b7bf5',
  },
  buttonEnabled: {
    backgroundColor: '#1b7bf5',
  },
  buttonDisabled: {
    backgroundColor: '#c8dafb',
    borderColor: '#c8dafb',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
  },
  status: {
    fontWeight: '700',
    color: '#223',
  },
  error: {
    color: '#c62828',
  },
  previewRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  previewCard: {
    flex: 1,
    minWidth: 160,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#e1e7ef',
  },
  previewLabel: {
    fontWeight: '700',
    marginBottom: 6,
  },
  previewImage: {
    width: '100%',
    height: 180,
    borderRadius: 8,
    backgroundColor: '#f0f2f5',
  },
  placeholder: {
    color: '#666',
  },
});
