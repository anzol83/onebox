import type * as PdfJs from 'pdfjs-dist';

let loader: Promise<typeof PdfJs> | null = null;

/** Lazily loads PDF.js and its worker only when a PDF tool needs to render pages. */
export function loadPdfJs(): Promise<typeof PdfJs> {
  loader ??= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([lib, worker]) => {
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    return lib;
  });
  return loader;
}
