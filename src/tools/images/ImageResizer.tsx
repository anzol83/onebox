import { useEffect, useState } from 'react';
import { Link2, Link2Off, Scaling } from 'lucide-react';
import { FileUploader } from '../../components/tools/FileUploader';
import { ImageFileBar, ImagePreview } from '../../components/tools/ImageFileBar';
import { ResultPanel } from '../../components/tools/ResultPanel';
import { Button } from '../../components/ui/Button';
import { DownloadButton } from '../../components/ui/DownloadButton';
import { ErrorMessage, LoadingState } from '../../components/ui/Feedback';
import { useImageSource } from '../../hooks/useImageSource';
import { useObjectUrl } from '../../hooks/useObjectUrl';
import { IMAGE_RULE, MAX_CANVAS_PIXELS, baseName, extFor } from '../../lib/files';
import { drawToCanvas, encodeCanvas, outputTypeFor } from '../../lib/canvas';
import { formatBytes } from '../../lib/format';

const MAX_DIM = 12000;

export default function ImageResizer() {
  const [file, setFile] = useState<File | null>(null);
  const { source, error: loadError, loading } = useImageSource(file);
  const [w, setW] = useState('');
  const [h, setH] = useState('');
  const [lock, setLock] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; w: number; h: number } | null>(null);
  const resultUrl = useObjectUrl(result?.blob);

  useEffect(() => {
    if (source) {
      setW(String(source.width));
      setH(String(source.height));
    }
  }, [source]);

  const ratio = source ? source.width / source.height : 1;
  const onW = (v: string) => {
    setW(v);
    setResult(null);
    const n = Number(v);
    if (lock && n > 0) setH(String(Math.max(1, Math.round(n / ratio))));
  };
  const onH = (v: string) => {
    setH(v);
    setResult(null);
    const n = Number(v);
    if (lock && n > 0) setW(String(Math.max(1, Math.round(n * ratio))));
  };
  const preset = (pct: number) => {
    if (!source) return;
    setW(String(Math.max(1, Math.round((source.width * pct) / 100))));
    setH(String(Math.max(1, Math.round((source.height * pct) / 100))));
    setResult(null);
  };

  const width = Number(w);
  const height = Number(h);
  const inRange = Number.isInteger(width) && Number.isInteger(height) && width >= 1 && height >= 1 && width <= MAX_DIM && height <= MAX_DIM;
  const tooBig = inRange && width * height > MAX_CANVAS_PIXELS;
  const valid = inRange && !tooBig;

  const resize = async () => {
    if (!source || !file || !valid) return;
    setBusy(true);
    setError(null);
    try {
      const type = outputTypeFor(file);
      const canvas = drawToCanvas(source.img, { width, height, background: type === 'image/jpeg' ? '#ffffff' : undefined });
      const blob = await encodeCanvas(canvas, type, 0.92);
      setResult({ blob, w: width, h: height });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The image could not be resized.');
    } finally {
      setBusy(false);
    }
  };

  const reset = () => { setFile(null); setResult(null); setError(null); };

  return (
    <div className="card space-y-5 p-4 sm:p-6">
      {!file ? (
        <FileUploader rule={IMAGE_RULE} onFiles={([f]) => { setFile(f); setResult(null); }} />
      ) : loading ? (
        <LoadingState label="Loading image…" />
      ) : (
        <>
          <ImageFileBar file={file} width={source?.width} height={source?.height} onRemove={reset} />
          {loadError && <ErrorMessage>{loadError}</ErrorMessage>}
          {source && (
            <>
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label htmlFor="rw" className="label">Width (px)</label>
                  <input id="rw" type="number" min={1} max={MAX_DIM} value={w} onChange={(e) => onW(e.target.value)} className="input w-32" aria-invalid={!valid} />
                </div>
                <button
                  type="button"
                  onClick={() => setLock(!lock)}
                  aria-pressed={lock}
                  aria-label={lock ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                  title={lock ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
                  className="mb-0.5 grid size-10 place-items-center rounded-xl border border-line text-muted hover:text-fg aria-pressed:border-accent-500 aria-pressed:text-accent-600"
                >
                  {lock ? <Link2 className="size-4" /> : <Link2Off className="size-4" />}
                </button>
                <div>
                  <label htmlFor="rh" className="label">Height (px)</label>
                  <input id="rh" type="number" min={1} max={MAX_DIM} value={h} onChange={(e) => onH(e.target.value)} className="input w-32" aria-invalid={!valid} />
                </div>
                <div className="flex flex-wrap gap-2">
                  {[25, 50, 75].map((p) => (
                    <button key={p} type="button" className="chip" onClick={() => preset(p)}>{p}%</button>
                  ))}
                </div>
              </div>
              <p className="text-sm text-muted">Maintain aspect ratio: <strong className="text-fg">{lock ? 'On' : 'Off'}</strong></p>
              {!inRange && <ErrorMessage>Enter whole numbers between 1 and {MAX_DIM.toLocaleString()} pixels.</ErrorMessage>}
              {tooBig && <ErrorMessage>{width} × {height} is too large for browsers to process reliably (over 16 megapixels). Please choose smaller dimensions.</ErrorMessage>}
              {error && <ErrorMessage>{error}</ErrorMessage>}
              <div className="grid gap-4 sm:grid-cols-2">
                <ImagePreview src={source.url} alt="Original" caption={`Original · ${source.width} × ${source.height}`} />
                <ImagePreview src={resultUrl} alt="Resized preview" caption={result ? `Resized · ${result.w} × ${result.h} · ${formatBytes(result.blob.size)}` : 'Resized'} />
              </div>
              {result ? (
                <ResultPanel title="Image resized" actions={<DownloadButton blob={result.blob} filename={`${baseName(file.name)}-${result.w}x${result.h}.${extFor(result.blob, 'png')}`} />}>
                  {result.w} × {result.h} px · {formatBytes(result.blob.size)}
                </ResultPanel>
              ) : (
                <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={resize} loading={busy} disabled={!valid}>
                  {!busy && <Scaling className="size-5" aria-hidden />} Resize image
                </Button>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
