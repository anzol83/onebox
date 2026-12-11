import { useCallback, useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { loadPdfJs } from '../lib/pdfjs';

/**
 * Opens a PDF with PDF.js for previews only (processing uses pdf-lib). Renders page
 * thumbnails one at a time through a queue so large documents stay responsive.
 */
export function usePdfPreview(file: File | null) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [failed, setFailed] = useState(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    setDoc(null);
    setFailed(false);
    if (!file) return;
    let cancelled = false;
    let destroy: (() => Promise<void>) | null = null;
    (async () => {
      try {
        const pdfjs = await loadPdfJs();
        const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isOffscreenCanvasSupported: false });
        destroy = () => task.destroy();
        const d = await task.promise;
        if (cancelled) return void task.destroy();
        setDoc(d);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, [file]);

  /** Renders a page to a small JPEG data URL. Resolves null if rendering fails. */
  const renderThumb = useCallback((pageNumber: number, width = 120): Promise<string | null> => {
    const d = doc;
    if (!d) return Promise.resolve(null);
    const job = queue.current.then(async () => {
      try {
        const page = await d.getPage(pageNumber);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: (width * 2) / base.width }); // 2x for sharp thumbnails
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;
        page.cleanup();
        const url = canvas.toDataURL('image/jpeg', 0.75);
        canvas.width = canvas.height = 0;
        return url;
      } catch {
        return null;
      }
    });
    queue.current = job;
    return job;
  }, [doc]);

  return { doc, failed, renderThumb };
}
