import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { FileUploader } from '../../components/tools/FileUploader';
import { ImageFileBar, ImagePreview } from '../../components/tools/ImageFileBar';
import { ResultPanel } from '../../components/tools/ResultPanel';
import { Button } from '../../components/ui/Button';
import { DownloadButton } from '../../components/ui/DownloadButton';
import { Segmented } from '../../components/ui/Segmented';
import { ErrorMessage, LoadingState, Notice } from '../../components/ui/Feedback';
import { useImageSource } from '../../hooks/useImageSource';
import { useObjectUrl } from '../../hooks/useObjectUrl';
import { FORMAT_EXT, IMAGE_RULE, baseName, canEncode } from '../../lib/files';
import { drawToCanvas, encodeCanvas } from '../../lib/canvas';
import { formatBytes } from '../../lib/format';

const ALL = [
  { value: 'image/png', label: 'PNG' },
  { value: 'image/jpeg', label: 'JPEG' },
  { value: 'image/webp', label: 'WebP' },
];

export default function ImageConverter() {
  const formats = useMemo(() => ALL.filter((f) => canEncode(f.value)), []);
  const [file, setFile] = useState<File | null>(null);
  const { source, error: loadError, loading } = useImageSource(file);
  const [target, setTarget] = useState(formats.find((f) => f.value === 'image/webp')?.value ?? 'image/png');
  const [quality, setQuality] = useState(90);
  const [bg, setBg] = useState('#ffffff');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; type: string } | null>(null);
  const resultUrl = useObjectUrl(result?.blob);

  const convert = async () => {
    if (!source || !file) return;
    setBusy(true);
    setError(null);
    try {
      const canvas = drawToCanvas(source.img, { width: source.width, height: source.height, background: target === 'image/jpeg' ? bg : undefined });
      const blob = await encodeCanvas(canvas, target, quality / 100);
      if (blob.type !== target) throw new Error('Your browser cannot create this format. Please choose another one.');
      setResult({ blob, type: target });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The image could not be converted.');
    } finally {
      setBusy(false);
    }
  };

  const lossy = target !== 'image/png';
  const missing = ALL.filter((f) => !formats.includes(f)).map((f) => f.label);

  return (
    <div className="card space-y-5 p-4 sm:p-6">
      {!file ? (
        <FileUploader rule={IMAGE_RULE} onFiles={([f]) => { setFile(f); setResult(null); }} />
      ) : loading ? (
        <LoadingState label="Loading image…" />
      ) : (
        <>
          <ImageFileBar file={file} width={source?.width} height={source?.height} onRemove={() => { setFile(null); setResult(null); setError(null); }} />
          {loadError && <ErrorMessage>{loadError}</ErrorMessage>}
          {source && (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <Segmented label="Convert to" value={target} onChange={(v) => { setTarget(v); setResult(null); }} options={formats} />
                {lossy ? (
                  <div>
                    <label htmlFor="cq" className="label">Quality: {quality}%</label>
                    <input id="cq" type="range" min={10} max={100} step={5} value={quality} onChange={(e) => { setQuality(Number(e.target.value)); setResult(null); }} className="w-full accent-accent-500" />
                  </div>
                ) : (
                  <p className="self-end text-sm text-muted">PNG is lossless — no quality setting needed.</p>
                )}
              </div>
              {target === 'image/jpeg' && (
                <div className="flex items-center gap-3">
                  <label htmlFor="jbg" className="text-sm text-muted">Background for transparent areas</label>
                  <input id="jbg" type="color" value={bg} onChange={(e) => { setBg(e.target.value); setResult(null); }} className="h-9 w-12 rounded-lg border border-line bg-surface p-1" />
                </div>
              )}
              {missing.length > 0 && <Notice>Your browser can’t create {missing.join(' or ')} images, so {missing.length > 1 ? 'they are' : 'it is'} not offered.</Notice>}
              {error && <ErrorMessage>{error}</ErrorMessage>}
              <div className="grid gap-4 sm:grid-cols-2">
                <ImagePreview src={source.url} alt="Original" caption={`Original · ${formatBytes(file.size)}`} />
                <ImagePreview src={resultUrl} alt="Converted preview" caption={result ? `${FORMAT_EXT[result.type].toUpperCase()} · ${formatBytes(result.blob.size)}` : 'Converted'} />
              </div>
              {result ? (
                <ResultPanel title={`Converted to ${FORMAT_EXT[result.type].toUpperCase()}`} actions={<DownloadButton blob={result.blob} filename={`${baseName(file.name)}.${FORMAT_EXT[result.type]}`} />}>
                  {formatBytes(file.size)} → {formatBytes(result.blob.size)}
                </ResultPanel>
              ) : (
                <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={convert} loading={busy}>
                  {!busy && <RefreshCw className="size-5" aria-hidden />} Convert image
                </Button>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
