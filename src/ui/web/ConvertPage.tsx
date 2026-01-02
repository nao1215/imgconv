import type { ConvertOptions } from '@/src/core/types';
import { webImageConverter } from '@/src/platform/web';
import { convertImage } from '@/src/usecases/convertImage';
import { useState } from 'react';

type State =
  | { type: 'idle' }
  | { type: 'converting' }
  | { type: 'success'; url: string }
  | { type: 'error'; message: string };

export function ConvertPage() {
  const [state, setState] = useState<State>({ type: 'idle' });
  const [format, setFormat] = useState<ConvertOptions['format']>('png');

  async function onFileSelected(file: File) {
    setState({ type: 'converting' });

    try {
      const buffer = await file.arrayBuffer();

      const result = await convertImage(
        webImageConverter,
        { data: new Uint8Array(buffer) },
        {
          format,
          stripMetadata: true,
        },
      );

      if (result.ok) {
        const data = result.value.data;

        const safeBuffer = data.slice().buffer;

        const blob = new Blob([safeBuffer], {
          type: `image/${result.value.format}`,
        });

        setState({
          type: 'success',
          url: URL.createObjectURL(blob),
        });
      } else {
        setState({
          type: 'error',
          message: result.error.type,
        });
      }
    } catch {
      setState({
        type: 'error',
        message: 'unexpected_error',
      });
    }
  }

  return (
    <main style={{ padding: 24, fontFamily: 'sans-serif' }}>
      <h1>imgconv</h1>

      <input
        type="file"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelected(file);
        }}
      />

      <div style={{ marginTop: 12 }}>
        <label>
          Format:{' '}
          <select
            value={format}
            onChange={(e) =>
              setFormat(e.target.value as ConvertOptions['format'])
            }
          >
            <option value="png">png</option>
            <option value="jpeg">jpeg</option>
            <option value="webp">webp</option>
          </select>
        </label>
      </div>

      <div style={{ marginTop: 16 }}>
        {state.type === 'idle' && <p>Select an image.</p>}
        {state.type === 'converting' && <p>Converting…</p>}
        {state.type === 'error' && (
          <p style={{ color: 'red' }}>Error: {state.message}</p>
        )}
        {state.type === 'success' && (
          <img
            src={state.url}
            alt="Converted result"
            style={{ maxWidth: '100%', marginTop: 12 }}
          />
        )}
      </div>
    </main>
  );
}
