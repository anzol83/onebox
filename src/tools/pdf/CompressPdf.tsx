import { useMemo, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { FileArchive, FileText, X } from 'lucide-react';
import { FileUploader } from '../../components/tools/FileUploader';
import { ResultPanel } from '../../components/tools/ResultPanel';
import { Button } from '../../components/ui/Button';
import { DownloadButton } from '../../components/ui/DownloadButton';
import { Segmented } from '../../components/ui/Segmented';
import { Stat } from '../../components/ui/Stat';
import { ErrorMessage, Notice } from '../../components/ui/Feedback';
import { PDF_RULE, baseName, canvasToBlob } from '../../lib/files';
import { loadPdf, pdfBlob } from '../../lib/pdf';
import { loadPdfJs } from '../../lib/pdfjs';
import { usePdfPreview } from '../../hooks/usePdfPreview';
import { PdfThumb } from '../../components/tools/PdfThumb';
import { formatBytes, percentChange } from '../../lib/format';

type Method = 'lossless' | 'balanced' | 'strong';

const RASTER: Record<Exclude<Method, 'lossless'>, { dpi: number; quality: number }> = {
  balanced: { dpi: 150, quality: 0.75 },
  strong: { dpi: 100, quality: 0.6 },
};
const MAX_PAGES_RASTER = 300;
const MAX_PAGE_PIXELS = 12_000_000; // keeps oversized pages (posters, drawings) within canvas limits

/** Re-saves the document with object streams; removes unused objects and redundant structure. */
async function optimizeLossless(data: ArrayBuffer): Promise<Uint8Array> {
  const doc = await loadPdf(data);
  return doc.save({ useObjectStreams: true, addDefaultPage: false });
}

/** Renders each page to a JPEG and rebuilds the PDF. Big savings for scans/photos; text becomes an image. */
async function rasterize(data: ArrayBuffer, method: Exclude<Method, 'lossless'>, onProgress: (p: number) => void): Promise<Uint8Array> {
  const { dpi, quality } = RASTER[method];
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({ data: new Uint8Array(data.slice(0)), isOffscreenCanvasSupported: false });
  try {
    const src = await task.promise;
    if (src.numPages > MAX_PAGES_RASTER) throw new Error(`Image compression supports up to ${MAX_PAGES_RASTER} pages.`);
    const out = await PDFDocument.create();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    for (let i = 1; i <= src.numPages; i++) {
      const page = await src.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(dpi / 72, Math.sqrt(MAX_PAGE_PIXELS / (base.width * base.height)));
      const viewport = page.getViewport({ scale });
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      const jpg = await canvasToBlob(canvas, 'image/jpeg', quality);
      const img = await out.embedJpg(await jpg.arrayBuffer());
      const p = out.addPage([base.width, base.height]);
      p.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
      page.cleanup();
      onProgress(i / src.numPages);
    }
    canvas.width = canvas.height = 0;
    return out.save({ useObjectStreams: true });
  } finally {
    await task.destroy();
  }
}

export default function CompressPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [method, setMethod] = useState<Method>('lossless');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; method: Method } | null>(null);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    setProgress(0);
    try {
      const data = await file.arrayBuffer();
      if (method === 'lossless') await loadPdf(data.slice(0), `“${file.name}”`); // validate early with a clear message
      const bytes = method === 'lossless' ? await optimizeLossless(data) : await rasterize(data, method, setProgress);
      setResult({ blob: pdfBlob(bytes), method });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      setError(/password|encrypt/i.test(msg) ? 'This PDF is password-protected. Remove the protection and try again.' : msg || 'The PDF could not be compressed.');
    } finally {
      setBusy(false);
    }
  };

  const smaller = result && file ? result.blob.size < file.size : false;
  const change = result && file ? percentChange(file.size, result.blob.size) : 0;

  return (
    <div className="card space-y-5 p-4 sm:p-6">
      {!file ? (
        <FileUploader rule={PDF_RULE} onFiles={([f]) => { setFile(f); setResult(null); setError(null); }} />
      ) : (
        <>
          <div className="flex items-center gap-3 rounded-xl border border-line p-3">
            <FileText className="size-6 shrink-0 text-red-500" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted">{formatBytes(file.size)}</p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => { setFile(null); setResult(null); setError(null); }} aria-label="Remove file" disabled={busy}><X className="size-4" /></Button>
          </div>

          <Segmented
            label="Compression method"
            value={method}
            onChange={(m) => { setMethod(m); setResult(null); }}
            options={[
              { value: 'lossless', label: 'Lossless optimize' },
              { value: 'balanced', label: 'Image — balanced (150 DPI)' },
              { value: 'strong', label: 'Image — strong (100 DPI)' },
            ]}
          />
          {method === 'lossless' ? (
            <Notice>Restructures the file without changing content. Keeps text selectable. Savings are usually modest and depend on how the PDF was made.</Notice>
          ) : (
            <Notice tone="warning">
              Converts every page to a compressed image at {RASTER[method].dpi} DPI. Works best for scans and photo-heavy PDFs.{' '}
              <strong>Trade-offs:</strong> text will no longer be selectable or searchable, links, bookmarks and form fields are removed, and fine print may look softer
              {method === 'strong' ? ' — 100 DPI is fine on screen but can look blurry when printed' : ''}. Check the preview before downloading.
            </Notice>
          )}

          {error && <ErrorMessage>{error}</ErrorMessage>}

          {busy && method !== 'lossless' && (
            <div aria-live="polite">
              <div className="flex justify-between text-xs text-muted"><span>Compressing pages…</span><span>{Math.round(progress * 100)}%</span></div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle"><div className="h-full rounded-full bg-accent-500 transition-all" style={{ width: `${progress * 100}%` }} /></div>
            </div>
          )}

          {result && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Stat label="Original" value={formatBytes(file.size)} />
                <Stat label="Result" value={formatBytes(result.blob.size)} />
                <Stat label="Change" value={`${change > 0 ? '+' : ''}${change.toFixed(1)}%`} className="col-span-2 sm:col-span-1" />
              </div>
              {smaller && result.method !== 'lossless' && <QualityPreview original={file} result={result.blob} />}
              {smaller ? (
                <ResultPanel title={`Reduced by ${Math.abs(change).toFixed(1)}%`} actions={<DownloadButton blob={result.blob} filename={`${baseName(file.name)}-compressed.pdf`} label="Download compressed PDF" />}>
                  Saved {formatBytes(file.size - result.blob.size)}.
                </ResultPanel>
              ) : (
                <Notice tone="warning">
                  <strong>No reduction was possible with this method</strong> — the result would be {result.blob.size === file.size ? 'the same size' : 'larger'} than your original, so there is nothing to download.
                  {result.method === 'lossless' ? ' Your PDF is already well optimized. If it contains scanned pages or large photos, try an image method.' : ' This PDF is likely mostly text or already compressed. Try lossless optimization instead.'}
                </Notice>
              )}
            </div>
          )}

          {!result && (
            <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={run} loading={busy}>
              {!busy && <FileArchive className="size-5" aria-hidden />} {busy ? 'Compressing…' : 'Compress PDF'}
            </Button>
          )}
          {result && <Button onClick={() => setResult(null)}>Try another method</Button>}
        </>
      )}
    </div>
  );
}

/** Side-by-side first-page preview so people can judge quality before downloading. */
function QualityPreview({ original, result }: { original: File; result: Blob }) {
  const resultFile = useMemo(() => new File([result], 'compressed.pdf', { type: 'application/pdf' }), [result]);
  const a = usePdfPreview(original);
  const b = usePdfPreview(resultFile);
  return (
    <div>
      <p className="mb-2 text-sm font-medium">Quality check — page 1</p>
      <div className="grid grid-cols-2 gap-3">
        {[{ label: 'Original', p: a }, { label: 'Compressed', p: b }].map(({ label, p }) => (
          <figure key={label} className="min-w-0">
            <PdfThumb render={p.failed ? null : p.renderThumb} page={1} width={360} alt={`${label}, page 1`} className="aspect-[3/4] w-full" />
            <figcaption className="mt-1 text-center text-xs text-muted">{label}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
