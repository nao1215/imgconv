import React, { useCallback, useId, useMemo, useRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

type Props = {
  onFiles: (files: FileList | File[]) => void;
  label: string;
  sublabel?: string;
};

/**
 * Web-only dropzone and file picker.
 * Falls back to a simple notice on native platforms.
 */
export function FileDropzone({ onFiles, label, sublabel }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const inputId = useId();
  const clickInput = useCallback(() => inputRef.current?.click(), []);
  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (files && files.length > 0) onFiles(files);
      // Reset so the same file can be selected twice in a row.
      if (inputRef.current) inputRef.current.value = '';
    },
    [onFiles],
  );
  const isWeb = Platform.OS === 'web';
  const webHandlers = useMemo(() => {
    if (!isWeb) return null;
    return {
      onDragOver: (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';
      },
      onDragEnter: (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
      },
      onDrop: (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer?.files) onFiles(e.dataTransfer.files);
      },
      onClick: clickInput,
      onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          clickInput();
        }
      },
    } as const;
  }, [clickInput, isWeb, onFiles]);

  if (!isWeb) {
    return (
      <View style={styles.zone}>
        <Text style={styles.label}>{label}</Text>
        {sublabel ? <Text style={styles.sub}>{sublabel}</Text> : null}
        <Text style={styles.sub}>
          File picking is only available on web. Add a native picker to support
          Android/iOS.
        </Text>
      </View>
    );
  }

  return (
    <div
      {...(webHandlers as unknown as React.HTMLAttributes<HTMLDivElement>)}
      role="button"
      tabIndex={0}
      aria-label={label}
      style={webZoneStyle}
    >
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          handleFiles(e.target.files);
        }}
      />
      <label htmlFor={inputId} style={{ cursor: 'inherit' }}>
        <div style={{ fontWeight: 700, color: '#1f2937' }}>{label}</div>
        {sublabel ? (
          <div style={{ marginTop: 6, color: '#666', fontSize: 14 }}>
            {sublabel}
          </div>
        ) : null}
      </label>
    </div>
  );
}

const styles = StyleSheet.create({
  zone: {
    position: 'relative',
    borderWidth: 2,
    borderColor: '#b5c0d0',
    borderStyle: 'dashed',
    backgroundColor: '#f8fbff',
    padding: 18,
    borderRadius: 12,
    cursor: 'pointer',
    overflow: 'hidden',
  },
  label: {
    fontWeight: '700',
    color: '#1f2937',
  },
  sub: {
    marginTop: 6,
    color: '#666',
    fontSize: 14,
  },
});

const webZoneStyle: React.CSSProperties = {
  position: 'relative',
  border: '2px dashed #b5c0d0',
  backgroundColor: '#f8fbff',
  padding: 18,
  borderRadius: 12,
  cursor: 'pointer',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
};
