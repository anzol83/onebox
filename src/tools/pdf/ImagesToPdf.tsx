import { useEffect, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { FileImage, Trash2 } from 'lucide-react';
import { FileUploader } from '../../components/tools/FileUploader';
import { SortableList } from '../../components/tools/SortableList';
import { ResultPanel } from '../../components/tools/ResultPanel';
import { Button } from '../../components/ui/Button';
import { DownloadButton } from '../../components/ui/DownloadButton';
import { Segmented } from '../../components/ui/Segmented';
import { ErrorMessage, Notice } from '../../components/ui/Feedback';
import { IMAGE_RULE, canvasToBlob, loadImage, uid } from '../../lib/files';
import { jpegOrientation } from '../../lib/exif';
import { pdfBlob } from '../../lib/pdf';
import { formatBytes, pluralize } from '../../lib/format';

interface Item {
  id: string;
  file: File;
  url: string;
}

type PageSize = 'fit' | 'a4' | 'letter';
type Orientation = 'auto' | 'portrait' | 'landscape';
const MAX_IMAGES = 200;
type Margin = 'none' | 'small' | 'large';
const SIZES = { a4: [595.28, 841.89], letter: [612, 792] } as const;
const MARGINS: Record<Margin, number> = { none: 0, small: 20, large: 48 };

/** Returns bytes pdf-lib can embed directly, re-encoding WebP and rotated JPEGs through a canvas. */
async function toEmbeddable(file: File, forceCanvas = false): Promise<{ bytes: ArrayBuffer; kind: 'jpg' | 'png' }> {
  const isJpeg = file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);
  const isPng = file.type === 'image/png' || /\.png$/i.test(file.name);
  if (!forceCanvas && isPng) return { bytes: await file.arrayBuffer(), kind: 'png' };
  if (!forceCanvas && isJpeg && (await jpegOrientation(file)) === 1) return { bytes: await file.arrayBuffer(), kind: 'jpg' };
  // WebP, or JPEG with EXIF rotation: the browser draws it upright; re-encode it.
  const { img, url } = await loadImage(file);
  try {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d')!;
    const keepAlpha = !isJpeg;
    if (!keepAlpha) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.drawImage(img, 0, 0);
    const blob = await canvasToBlob(c, keepAlpha ? 'image/png' : 'image/jpeg', 0.92);
    return { bytes: await blob.arrayBuffer(), kind: keepAlpha ? 'png' : 'jpg' };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function ImagesToPdf() {
  const [items, setItems] = useState<Item[]>([]);
  const [size, setSize] = useState<PageSize>('a4');
  const [margin, setMargin] = useState<Margin>('small');
  const [orientation, setOrientation] = useState<Orientation>('auto');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Blob | null>(null);

  // Revoke preview URLs when items are removed or the tool unmounts.
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const live = new Set(items.map((i) => i.url));
    urls.current.forEach((u) => {
      if (!live.has(u)) {
        URL.revokeObjectURL(u);
        urls.current.delete(u);
      }
    });
  }, [items]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const [notice, setNotice] = useState<string | null>(null);
  const add = (files: File[]) => {
    setResult(null);
    setNotice(null);
    const room = MAX_IMAGES - items.length;
    if (files.length > room) setNotice(`You can add up to ${MAX_IMAGES} images. Some files were not added.`);
    const next = files.slice(0, Math.max(0, room)).map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      return { id: uid(), file, url };
    });
    setItems((prev) => [...prev, ...next]);
  };

  const convert = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const pdf = await PDFDocument.create();
      for (const item of items) {
        let embedded;
        try {
          const { bytes, kind } = await toEmbeddable(item.file);
          embedded = kind === 'png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
        } catch {
          // Unusual encodings (16-bit PNG, CMYK JPEG…): let the browser decode and re-encode it.
          try {
            const { bytes, kind } = await toEmbeddable(item.file, true);
            embedded = kind === 'png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
          } catch {
            throw new Error(`“${item.file.name}” could not be read as an image. It may be damaged — remove it and try again.`);
          }
        }
        const { width: iw, height: ih } = embedded;
        if (size === 'fit') {
          const m = MARGINS[margin];
          const page = pdf.addPage([iw + m * 2, ih + m * 2]);
          page.drawImage(embedded, { x: m, y: m, width: iw, height: ih });
        } else {
          let [pw, ph]: number[] = [...SIZES[size]];
          const landscape = orientation === 'landscape' || (orientation === 'auto' && iw > ih);
          if (landscape) [pw, ph] = [ph, pw];
          const m = MARGINS[margin];
          const scale = Math.min((pw - m * 2) / iw, (ph - m * 2) / ih);
          const w = iw * scale;
          const h = ih * scale;
          const page = pdf.addPage([pw, ph]);
          page.drawImage(embedded, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
        }
      }
      setResult(pdfBlob(await pdf.save({ useObjectStreams: true })));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The PDF could not be created.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card space-y-5 p-4 sm:p-6">
      {items.length === 0 ? (
        <FileUploader rule={IMAGE_RULE} multiple onFiles={add} />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">{pluralize(items.length, 'image')} · one per page</h2>
            <Button size="sm" variant="ghost" onClick={() => { setItems([]); setResult(null); }}><Trash2 className="size-4" aria-hidden /> Remove all</Button>
          </div>
          <SortableList
            items={items}
            onChange={(n) => { setItems(n); setResult(null); }}
            itemLabel={(i) => i.file.name}
            render={(item) => (
              <div className="flex min-w-0 items-center gap-3">
                <img src={item.url} alt="" className="checker size-12 shrink-0 rounded-lg border border-line object-cover" loading="lazy" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.file.name}</p>
                  <p className="text-xs text-muted">Page {items.indexOf(item) + 1} · {formatBytes(item.file.size)}</p>
                </div>
              </div>
            )}
          />
          {items.length < MAX_IMAGES && <FileUploader rule={IMAGE_RULE} multiple onFiles={add} compact title="Add more images" />}
          <div className="grid gap-4 sm:grid-cols-2">
            <Segmented label="Page size" value={size} onChange={(v) => { setSize(v); setResult(null); }} options={[{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'US Letter' }, { value: 'fit', label: 'Fit to image' }]} />
            <Segmented label="Margin" value={margin} onChange={(v) => { setMargin(v); setResult(null); }} options={[{ value: 'none', label: 'None' }, { value: 'small', label: 'Small' }, { value: 'large', label: 'Large' }]} />
            {size !== 'fit' && (
              <Segmented label="Orientation" value={orientation} onChange={(v) => { setOrientation(v); setResult(null); }} options={[{ value: 'auto', label: 'Auto (match image)' }, { value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' }]} />
            )}
          </div>
          {notice && <Notice tone="warning">{notice}</Notice>}
          {error && <ErrorMessage>{error}</ErrorMessage>}
          {result ? (
            <ResultPanel title="Your PDF is ready" actions={<DownloadButton blob={result} filename="images.pdf" label="Download PDF" />}>
              {pluralize(items.length, 'page')} · {formatBytes(result.size)}
            </ResultPanel>
          ) : (
            <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={convert} loading={busy}>
              {!busy && <FileImage className="size-5" aria-hidden />} {busy ? 'Creating PDF…' : 'Create PDF'}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
