import { useState } from 'react';
import { Combine, Trash2 } from 'lucide-react';
import { FileUploader } from '../../components/tools/FileUploader';
import { SortableList } from '../../components/tools/SortableList';
import { ResultPanel } from '../../components/tools/ResultPanel';
import { PdfThumb } from '../../components/tools/PdfThumb';
import { Button } from '../../components/ui/Button';
import { DownloadButton } from '../../components/ui/DownloadButton';
import { ErrorMessage, Notice } from '../../components/ui/Feedback';
import { usePdfPreview } from '../../hooks/usePdfPreview';
import { MB, PDF_RULE, uid } from '../../lib/files';
import { loadPdf, mergePdfs, pdfBlob, PdfReadError } from '../../lib/pdf';
import { formatBytes, pluralize } from '../../lib/format';

const MAX_FILES = 50;
const MAX_TOTAL_BYTES = 300 * MB;

interface Item {
  id: string;
  file: File;
  pages: number | null;
  error?: string;
}

function ItemRow({ item }: { item: Item }) {
  const { renderThumb } = usePdfPreview(item.error ? null : item.file);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <PdfThumb render={item.error ? null : renderThumb} page={1} alt={`First page of ${item.file.name}`} className="h-14 w-11" />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium" title={item.file.name}>{item.file.name}</p>
        <p className={item.error ? 'text-xs text-red-600 dark:text-red-400' : 'text-xs text-muted'}>
          {item.error ?? `${formatBytes(item.file.size)}${item.pages !== null ? ` · ${pluralize(item.pages, 'page')}` : ' · reading…'}`}
        </p>
      </div>
    </div>
  );
}

export default function MergePdf() {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; pages: number } | null>(null);

  const addFiles = (files: File[]) => {
    setResult(null);
    setError(null);
    setNotice(null);
    const room = MAX_FILES - items.length;
    let accepted = files.slice(0, Math.max(0, room));
    const skipped: string[] = [];
    if (files.length > accepted.length) skipped.push(`You can merge up to ${MAX_FILES} files at once.`);
    let total = items.reduce((n, i) => n + i.file.size, 0);
    accepted = accepted.filter((f) => {
      if (total + f.size > MAX_TOTAL_BYTES) return false;
      total += f.size;
      return true;
    });
    if (accepted.length < Math.min(files.length, Math.max(0, room))) skipped.push(`Some files were skipped because the total would exceed ${MAX_TOTAL_BYTES / MB} MB.`);
    if (skipped.length) setNotice(skipped.join(' '));

    const added = accepted.map((file) => ({ id: uid(), file, pages: null as number | null }));
    setItems((prev) => [...prev, ...added]);
    // Read page counts in the background so problems show up before merging.
    added.forEach(async (item) => {
      try {
        const doc = await loadPdf(await item.file.arrayBuffer(), `“${item.file.name}”`);
        const pages = doc.getPageCount();
        setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, pages, error: pages === 0 ? 'This PDF has no pages.' : undefined } : x)));
      } catch (e) {
        setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, error: e instanceof Error ? e.message : 'This file could not be read.' } : x)));
      }
    });
  };

  const merge = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const inputs = await Promise.all(items.map(async (i) => ({ name: i.file.name, data: await i.file.arrayBuffer() })));
      const { bytes, pages } = await mergePdfs(inputs);
      setResult({ blob: pdfBlob(bytes), pages });
    } catch (e) {
      setError(e instanceof PdfReadError ? e.message : 'The PDFs could not be merged. One of the files may be damaged — try removing it and merging again.');
    } finally {
      setBusy(false);
    }
  };

  const invalid = items.filter((i) => i.error);
  const reading = items.some((i) => i.pages === null && !i.error);
  const totalPages = items.reduce((n, i) => n + (i.pages ?? 0), 0);

  return (
    <div className="card space-y-5 p-4 sm:p-6">
      {items.length === 0 ? (
        <FileUploader rule={PDF_RULE} multiple onFiles={addFiles} />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">{pluralize(items.length, 'file')} · {pluralize(totalPages, 'page')}</h2>
            <Button size="sm" variant="ghost" onClick={() => { setItems([]); setResult(null); setError(null); setNotice(null); }}>
              <Trash2 className="size-4" aria-hidden /> Remove all
            </Button>
          </div>
          <p className="text-sm text-muted">Files are merged from top to bottom. Drag them, or use the arrows, to change the order.</p>
          <SortableList
            items={items}
            onChange={(next) => { setItems(next); setResult(null); }}
            itemLabel={(i) => i.file.name}
            render={(item) => <ItemRow item={item} />}
          />
          {items.length < MAX_FILES && <FileUploader rule={PDF_RULE} multiple onFiles={addFiles} compact title="Add more PDFs" />}
          {notice && <Notice tone="warning">{notice}</Notice>}
          {items.length < 2 && <Notice>Add at least one more PDF to merge.</Notice>}
          {invalid.length > 0 && (
            <ErrorMessage>
              {invalid.length === 1 ? `“${invalid[0].file.name}” can’t be merged.` : `${invalid.length} files can’t be merged.`} Remove {invalid.length === 1 ? 'it' : 'them'} to continue.
            </ErrorMessage>
          )}
          {error && <ErrorMessage>{error}</ErrorMessage>}
          {result ? (
            <ResultPanel
              title="Your merged PDF is ready"
              actions={<DownloadButton blob={result.blob} filename="merged.pdf" label="Download merged PDF" />}
            >
              {pluralize(result.pages, 'page')} · {formatBytes(result.blob.size)}
            </ResultPanel>
          ) : (
            <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={merge} loading={busy} disabled={items.length < 2 || invalid.length > 0 || reading}>
              {!busy && <Combine className="size-5" aria-hidden />} {busy ? 'Merging…' : reading ? 'Reading files…' : 'Merge PDF'}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
