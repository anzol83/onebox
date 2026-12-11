import { useEffect, useRef, useState } from 'react';
import imageCompression from 'browser-image-compression';
import { FileUploader } from '../../components/tools/FileUploader';
import { ImageFileBar, ImagePreview } from '../../components/tools/ImageFileBar';
import { ResultPanel } from '../../components/tools/ResultPanel';
import { DownloadButton } from '../../components/ui/DownloadButton';
import { Stat } from '../../components/ui/Stat';
import { ErrorMessage, LoadingState, Notice } from '../../components/ui/Feedback';
import { Toggle } from '../../components/ui/Toggle';
import { useImageSource } from '../../hooks/useImageSource';
import { useObjectUrl } from '../../hooks/useObjectUrl';
import { IMAGE_RULE, baseName, extFor } from '../../lib/files';
import { outputTypeFor } from '../../lib/canvas';
import { formatBytes, percentChange } from '../../lib/format';

export default function ImageCompressor() {
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState(70);
  const [limitSize, setLimitSize] = useState(false);
  const [maxDim, setMaxDim] = useState(1920);
  const [maxDimDraft, setMaxDimDraft] = useState('1920');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Blob | null>(null);
  const { source, error: loadError } = useImageSource(file);
  const resultUrl = useObjectUrl(result);
  const run = useRef(0);

  // Recompress (debounced) whenever the file or settings change.
  useEffect(() => {
    if (!file || !source) return;
    const id = ++run.current;
    setBusy(true);
    setError(null);
    const t = setTimeout(async () => {
      try {
        const out = await imageCompression(file, {
          initialQuality: quality / 100,
          alwaysKeepResolution: !limitSize,
          maxWidthOrHeight: limitSize ? maxDim : undefined,
          maxSizeMB: Infinity,
          useWebWorker: false, // keep everything local: the worker would load code from a CDN
          fileType: outputTypeFor(file),
        });
        if (id === run.current) setResult(out);
      } catch {
        if (id === run.current) setError('This image could not be compressed. It may be damaged or too large for your browser. Try enabling “Limit dimensions”.');
      } finally {
        if (id === run.current) setBusy(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [file, source, quality, limitSize, maxDim]);

  const reset = () => {
    setFile(null);
    setResult(null);
    setError(null);
  };

  const isPng = file ? outputTypeFor(file) === 'image/png' : false;
  const smaller = file && result ? result.size < file.size : false;
  const change = file && result ? percentChange(file.size, result.size) : 0;

  return (
    <div className="card space-y-5 p-4 sm:p-6">
      {!file ? (
        <FileUploader rule={IMAGE_RULE} onFiles={([f]) => setFile(f)} />
      ) : (
        <>
          <ImageFileBar file={file} width={source?.width} height={source?.height} onRemove={reset} />
          {loadError && <ErrorMessage>{loadError}</ErrorMessage>}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="quality" className="label">Quality: {quality}%</label>
              <input id="quality" type="range" min={10} max={95} step={5} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-accent-500" />
              <div className="flex justify-between text-xs text-faint"><span>Smaller file</span><span>Better quality</span></div>
            </div>
            <div className="space-y-3">
              <Toggle label="Limit dimensions" description="Also scale down very large images" checked={limitSize} onChange={setLimitSize} />
              {limitSize && (
                <div className="flex items-center gap-2">
                  <label htmlFor="maxdim" className="text-sm text-muted">Longest side</label>
                  <input id="maxdim" type="number" inputMode="numeric" min={64} max={10000} value={maxDimDraft} onChange={(e) => { setMaxDimDraft(e.target.value); const n = Number(e.target.value); if (Number.isInteger(n) && n >= 64 && n <= 10000) setMaxDim(n); }} aria-invalid={Number(maxDimDraft) !== maxDim} className="input w-28" />
                  <span className="text-sm text-muted">px</span>
                </div>
              )}
            </div>
          </div>
          {isPng && <Notice>PNG is lossless, so quality works by reducing colours. For photos, converting to JPEG or WebP usually saves much more.</Notice>}

          <div className="grid gap-4 sm:grid-cols-2">
            <ImagePreview src={source?.url ?? null} alt="Original" caption={`Original · ${formatBytes(file.size)}`} />
            <div className="relative">
              <ImagePreview src={resultUrl} alt="Compressed preview" caption={result ? `Compressed · ${formatBytes(result.size)}` : 'Compressed'} />
              {busy && <div className="absolute inset-0 bottom-6 grid place-items-center rounded-xl bg-surface/70"><LoadingState label="Compressing…" /></div>}
            </div>
          </div>

          {error && <ErrorMessage>{error}</ErrorMessage>}
          {result && !busy && (
            <>
              <div className="grid grid-cols-3 gap-3">
                <Stat label="Original" value={formatBytes(file.size)} />
                <Stat label="Compressed" value={formatBytes(result.size)} />
                <Stat label="Saved" value={smaller ? `${Math.abs(change).toFixed(0)}%` : '0%'} />
              </div>
              {smaller ? (
                <ResultPanel title={`Reduced by ${Math.abs(change).toFixed(1)}%`} actions={<DownloadButton blob={result} filename={`${baseName(file.name)}-compressed.${extFor(result, 'jpg')}`} />}>
                  {formatBytes(file.size)} → {formatBytes(result.size)}
                </ResultPanel>
              ) : (
                <Notice tone="warning">
                  At this setting the result is not smaller than the original ({formatBytes(result.size)} vs {formatBytes(file.size)}). Lower the quality or limit the dimensions — your original is likely already well compressed.
                </Notice>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
