import type { ConvertOptions, ImageFormat } from '@/src/core/types';
import { webImageConverter } from '@/src/platform/web';
import { Button } from '@/src/ui/components/Button';
import { Card } from '@/src/ui/components/Card';
import { SegmentedControl } from '@/src/ui/components/SegmentedControl';
import { FileDropzone } from '@/src/ui/web/FileDropzone';
import { convertImage } from '@/src/usecases/convertImage';
import { useEffect, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

/**
 * Supported locales for the web demo UI.
 */
type Locale = 'ja' | 'en';

/**
 * Canonical error keys surfaced to the UI layer.
 * Aligns with ImageConvertError plus UI-specific failures.
 */
type ErrorKey =
  | 'FileNotSelected'
  | 'NoConvertedFiles'
  | 'UnexpectedError'
  | 'InvalidOptions'
  | 'UnsupportedFormat'
  | 'DecodeFailed'
  | 'EncodeFailed';

/**
 * Item representing one file in the conversion queue.
 */
type FileItem = {
  id: string;
  file: File;
  originalUrl: string;
  convertedUrl: string | null;
  convertedFormat?: ImageFormat;
  status: 'idle' | 'converting' | 'success' | 'error';
  error?: ErrorKey;
};

/**
 * Localized strings for the convert page.
 */
const messages: Record<
  Locale,
  {
    formatLabel: string;
    convertAll: string;
    downloadAll: string;
    converting: string;
    original: string;
    converted: string;
    sizeLabel: string;
    sizes: Record<SizePreset, string>;
    selectFile: string;
    notConverted: string;
    dropLabel: string;
    dropSub: string;
    languageLabel: string;
    status: {
      idle: string;
      converting: string;
      success: string;
      error: string;
    };
    errors: Record<ErrorKey, string>;
  }
> = {
  ja: {
    formatLabel: '形式',
    convertAll: '選択した画像を変換',
    downloadAll: '一括ダウンロード',
    converting: '変換中',
    original: 'オリジナル',
    converted: '変換後',
    sizeLabel: 'リサイズ',
    sizes: {
      original: '元サイズ',
      'long-1200': '長辺1200px',
      'long-800': '長辺800px',
      'thumb-400': 'サムネ400px',
    },
    selectFile: 'ファイルを選択してください。',
    notConverted: 'まだ変換されていません。',
    dropLabel: 'ここにドラッグ＆ドロップ、またはクリックして画像を追加',
    dropSub: '複数ファイル対応・画像のみ受付',
    languageLabel: '言語',
    status: {
      idle: '未変換',
      converting: '変換中…',
      success: '完了',
      error: 'エラー',
    },
    errors: {
      FileNotSelected: 'ファイルが選択されていません',
      NoConvertedFiles: 'ダウンロード可能な画像がありません',
      UnexpectedError: '予期しないエラーが発生しました',
      InvalidOptions: 'オプションが無効です',
      UnsupportedFormat: '対応していない形式です',
      DecodeFailed: '画像の読み込みに失敗しました',
      EncodeFailed: '画像の書き出しに失敗しました',
    },
  },
  en: {
    formatLabel: 'Format',
    convertAll: 'Convert selected images',
    downloadAll: 'Download all',
    converting: 'Converting',
    original: 'Original',
    converted: 'Converted',
    sizeLabel: 'Resize',
    sizes: {
      original: 'Original size',
      'long-1200': 'Long edge 1200px',
      'long-800': 'Long edge 800px',
      'thumb-400': 'Thumb 400px',
    },
    selectFile: 'Please select a file.',
    notConverted: 'Not converted yet.',
    dropLabel: 'Drag & drop here or click to add images',
    dropSub: 'Supports multiple files; images only',
    languageLabel: 'Language',
    status: {
      idle: 'Pending',
      converting: 'Converting…',
      success: 'Done',
      error: 'Error',
    },
    errors: {
      FileNotSelected: 'No file selected',
      NoConvertedFiles: 'No converted images to download',
      UnexpectedError: 'Unexpected error occurred',
      InvalidOptions: 'Options are invalid',
      UnsupportedFormat: 'Format is not supported',
      DecodeFailed: 'Failed to decode the image',
      EncodeFailed: 'Failed to encode the image',
    },
  },
};

type State =
  | { type: 'idle' }
  | { type: 'converting' }
  | { type: 'success' }
  | { type: 'error'; message: string };

type SizePreset = 'original' | 'long-1200' | 'long-800' | 'thumb-400';

/**
 * Simple web UI to load, convert, and preview images with platform web converter.
 * Uses shared React Native style components plus a web-only dropzone.
 */
export function ConvertPage() {
  const [state, setState] = useState<State>({ type: 'idle' });
  const [items, setItems] = useState<FileItem[]>([]);
  const [format, setFormat] = useState<ConvertOptions['format']>('png');
  const [sizePreset, setSizePreset] = useState<SizePreset>('original');
  const [locale, setLocale] = useState<Locale>('ja');
  const itemsRef = useRef<FileItem[]>([]);

  const text = messages[locale];

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => {
        URL.revokeObjectURL(item.originalUrl);
        if (item.convertedUrl) URL.revokeObjectURL(item.convertedUrl);
      });
    };
  }, []);

  function handleFiles(fileList: FileList | File[]) {
    const accepted = Array.from(fileList).filter((file) =>
      file.type.startsWith('image/'),
    );

    if (!accepted.length) {
      setState({ type: 'error', message: 'UnsupportedFormat' });
      return;
    }

    setState({ type: 'idle' });
    const nextItems = accepted.map<FileItem>((file) => ({
      id:
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `file-${Date.now()}-${Math.random()}`,
      file,
      originalUrl: URL.createObjectURL(file),
      convertedUrl: null,
      status: 'idle',
    }));

    setItems((prev) => [...prev, ...nextItems]);
  }

  async function onConvertAll() {
    if (!items.length) {
      setState({ type: 'error', message: 'FileNotSelected' });
      return;
    }

    setState({ type: 'converting' });

    try {
      for (const item of itemsRef.current) {
        setItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id
              ? { ...entry, status: 'converting', error: undefined }
              : entry,
          ),
        );

        try {
          const buffer = await item.file.arrayBuffer();
          const resize =
            sizePreset === 'original'
              ? undefined
              : sizePreset === 'long-1200'
                ? { width: 1200, keepAspectRatio: true }
                : sizePreset === 'long-800'
                  ? { width: 800, keepAspectRatio: true }
                  : { width: 400, keepAspectRatio: true };
          const result = await convertImage(
            webImageConverter,
            { data: new Uint8Array(buffer) },
            {
              format,
              stripMetadata: true,
              resize,
            },
          );

          if (result.ok) {
            const safeBuffer = result.value.data.slice().buffer;
            const blob = new Blob([safeBuffer], {
              type: `image/${result.value.format}`,
            });

            setItems((prev) =>
              prev.map((entry) => {
                if (entry.id !== item.id) return entry;
                if (entry.convertedUrl) URL.revokeObjectURL(entry.convertedUrl);
                return {
                  ...entry,
                  convertedUrl: URL.createObjectURL(blob),
                  convertedFormat: result.value.format,
                  status: 'success',
                  error: undefined,
                };
              }),
            );
          } else {
            setItems((prev) =>
              prev.map((entry) =>
                entry.id === item.id
                  ? { ...entry, status: 'error', error: result.error.type }
                  : entry,
              ),
            );
          }
        } catch {
          setItems((prev) =>
            prev.map((entry) =>
              entry.id === item.id
                ? { ...entry, status: 'error', error: 'UnexpectedError' }
                : entry,
            ),
          );
        }
      }

      setState({ type: 'success' });
    } catch {
      setState({
        type: 'error',
        message: 'UnexpectedError',
      });
    }
  }

  function onDownloadAll() {
    const ready = itemsRef.current.filter((item) => item.convertedUrl);
    if (!ready.length) {
      setState({ type: 'error', message: 'NoConvertedFiles' });
      return;
    }

    ready.forEach((item, index) => {
      const link = document.createElement('a');
      link.href = item.convertedUrl as string;
      const base = item.file.name.replace(/\.[^/.]+$/, '');
      const ext = item.convertedFormat ?? format;
      link.download = `${base}-${index + 1}.${ext}`;
      link.click();
    });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.surface}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>imgconv</Text>
            <Text style={styles.subtitle}>
              Drop images or tap to queue them, then convert all at once.
              Original and converted previews appear side-by-side for each file.
            </Text>
          </View>
          <View style={styles.controlGroup}>
            <Text style={styles.label}>{text.languageLabel}</Text>
            <SegmentedControl
              options={[
                { value: 'ja', label: '日本語' },
                { value: 'en', label: 'English' },
              ]}
              value={locale}
              onChange={(val) => setLocale(val as Locale)}
            />
          </View>
        </View>

        <View style={styles.convertRow}>
          <Button
            label={text.convertAll}
            onPress={onConvertAll}
            disabled={!items.length || state.type === 'converting'}
            style={styles.convertButton}
          />
          <Button
            label={text.downloadAll}
            onPress={onDownloadAll}
            disabled={!items.some((it) => it.convertedUrl)}
            style={styles.convertButton}
          />
          <View style={{ minHeight: 20 }}>
            {state.type === 'converting' && (
              <Text style={styles.infoText}>{text.converting}…</Text>
            )}
            {state.type === 'error' && state.message && (
              <Text style={[styles.infoText, styles.errorText]}>
                {text.errors[state.message as ErrorKey] ?? state.message}
              </Text>
            )}
          </View>
        </View>

        <Card>
          <FileDropzone
            label={text.dropLabel}
            sublabel={text.dropSub}
            onFiles={handleFiles}
          />
        </Card>

        <View style={styles.controlsRow}>
          <View
            style={[
              styles.controlGroup,
              styles.controlsLeft,
              { flex: 1, minWidth: 240 },
            ]}
          >
            <Text style={styles.label}>{text.formatLabel}</Text>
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
        </View>

        <View style={styles.controlsRow}>
          <View
            style={[
              styles.controlGroup,
              styles.controlsLeft,
              { flex: 1, minWidth: 260 },
            ]}
          >
            <Text style={styles.label}>{text.sizeLabel}</Text>
            <SegmentedControl
              options={[
                { value: 'original', label: text.sizes.original },
                { value: 'long-1200', label: text.sizes['long-1200'] },
                { value: 'long-800', label: text.sizes['long-800'] },
                { value: 'thumb-400', label: text.sizes['thumb-400'] },
              ]}
              value={sizePreset}
              onChange={(val) => setSizePreset(val as SizePreset)}
            />
          </View>
        </View>

        <View style={styles.list}>
          {items.length === 0 && (
            <Text style={styles.placeholder}>{text.selectFile}</Text>
          )}

          {items.map((item) => (
            <Card key={item.id}>
              <View style={styles.itemHeader}>
                <Text style={styles.itemTitle}>{item.file.name}</Text>
                <View style={[styles.badge, badgeStyle(item.status)]}>
                  <Text style={badgeLabelStyle(item.status)}>
                    {text.status[item.status]}
                  </Text>
                </View>
              </View>

              <View style={styles.previewRow}>
                <View style={styles.previewColumn}>
                  <Text style={styles.previewLabel}>{text.original}</Text>
                  <Card padded={false}>
                    <Image
                      source={{ uri: item.originalUrl }}
                      style={styles.previewImage}
                      resizeMode="contain"
                    />
                  </Card>
                </View>
                <View style={styles.previewColumn}>
                  <Text style={styles.previewLabel}>{text.converted}</Text>
                  <Card padded={false}>
                    {item.convertedUrl ? (
                      <Image
                        source={{ uri: item.convertedUrl }}
                        style={styles.previewImage}
                        resizeMode="contain"
                      />
                    ) : (
                      <View style={styles.previewPlaceholder}>
                        <Text style={styles.placeholderText}>
                          {text.notConverted}
                        </Text>
                      </View>
                    )}
                  </Card>
                  {item.status === 'error' && item.error && (
                    <Text style={styles.errorText}>
                      {text.errors[item.error] ?? item.error}
                    </Text>
                  )}
                </View>
              </View>
            </Card>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

function badgeStyle(status: FileItem['status']): {
  backgroundColor: string;
  borderColor: string;
} {
  if (status === 'success')
    return { backgroundColor: '#e3f5e8', borderColor: '#b6e1c3' };
  if (status === 'error')
    return { backgroundColor: '#ffe8e5', borderColor: '#f5c4be' };
  if (status === 'converting')
    return { backgroundColor: '#e8f0ff', borderColor: '#c5d7ff' };
  return { backgroundColor: '#f2f4f7', borderColor: '#e1e7ef' };
}

function badgeLabelStyle(status: FileItem['status']) {
  return [
    styles.badgeLabel,
    status === 'success' && { color: '#1d8a4b' },
    status === 'error' && { color: '#c62828' },
  ];
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 24,
    backgroundColor: '#f6f8fb',
  },
  surface: {
    maxWidth: 1040,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 16,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 6,
    color: '#555',
  },
  controlGroup: {
    gap: 6,
  },
  label: {
    fontWeight: '700',
    color: '#333',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    width: '100%',
  },
  controlsLeft: {
    marginRight: 12,
  },
  convertButton: {
    minWidth: 200,
  },
  convertRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  infoText: {
    color: '#333',
  },
  errorText: {
    color: '#c62828',
  },
  list: {
    gap: 12,
  },
  placeholder: {
    color: '#666',
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemTitle: {
    fontWeight: '700',
    color: '#223',
  },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeLabel: {
    fontSize: 12,
    color: '#334',
    fontWeight: '600',
  },
  previewRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'stretch',
  },
  previewColumn: {
    flex: 1,
    gap: 6,
  },
  previewLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 10,
  },
  previewPlaceholder: {
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: '#666',
  },
});
