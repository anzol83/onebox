import { useMemo, useState } from 'react';
import type { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { Download, FileText, Scissors, X } from 'lucide-react';
import { FileUploader } from '../../components/tools/FileUploader';
import { ResultPanel } from '../../components/tools/ResultPanel';
import { PdfThumb } from '../../components/tools/PdfThumb';
import { Button } from '../../components/ui/Button';
import { DownloadButton } from '../../components/ui/DownloadButton';
import { Segmented } from '../../components/ui/Segmented';
import { ErrorMessage, LoadingState } from '../../components/ui/Feedback';
import { usePdfPreview } from '../../hooks/usePdfPreview';
import { PDF_RULE, baseName, downloadBlob, uniqueNames } from '../../lib/files';
import { extractPages, loadPdf, parseRanges, pdfBlob } from '../../lib/pdf';
import { formatBytes, pluralize } from '../../lib/format';
import { cn } from '../../lib/cn';

type Mode = 'ranges' | 'every' | 'single';
interface Part { name: string; blob: Blob; label: string; pages: number }

const MAX_GRID = 500;

function rangeLabel(start: number, end: number) {
  return start === end ? `Page ${start}` : `Pages ${start}–${end}`;
}

export default function SplitPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [doc, setDoc] = useState<PDFDocument | null>(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<Mode>('ranges');
  const [ranges, setRanges] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [parts, setParts] = useState<Part[] | null>(null);
  const [zipping, setZipping] = useState(false);
  const preview = usePdfPreview(doc ? file : null);

  const pageCount = doc?.getPageCount() ?? 0;

  // Live interpretation of the range input, so users see exactly what they'll get.
  const plan = useMemo((): { groups: { start: number; end: number }[]; error: string | null } => {
    if (!doc) return { groups: [], error: null };
    if (mode === 'every') return { groups: Array.from({ length: pageCount }, (_, i) => ({ start: i + 1, end: i + 1 })), error: null };
    try {
      return { groups: parseRanges(ranges, pageCount), error: null };
    } catch (e) {
      return { groups: [], error: e instanceof Error ? e.message : 'Invalid page ranges.' };
    }
  }, [doc, mode, ranges, pageCount]);

  const groupOfPage = useMemo(() => {
    const m = new Map<number, number>();
    plan.groups.forEach((g, gi) => {
      for (let p = g.start; p <= g.end; p++) if (!m.has(p)) m.set(p, gi);
    });
    return m;
  }, [plan]);

  const onFile = async ([f]: File[]) => {
    reset();
    setFile(f);
    setLoading(true);
    try {
      const d = await loadPdf(await f.arrayBuffer(), `“${f.name}”`);
      if (d.getPageCount() === 0) throw new Error(`“${f.name}” has no pages.`);
      setDoc(d);
      const n = d.getPageCount();
      setRanges(n > 1 ? `1-${Math.ceil(n / 2)}, ${Math.ceil(n / 2) + 1}-${n}` : '1');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read the PDF.');
      setFile(null);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setDoc(null);
    setParts(null);
    setError(null);
  };

  const split = async () => {
    if (!doc || !file || plan.error || !plan.groups.length) return;
    setError(null);
    setParts(null);
    setBusy(true);
    setProgress(0);
    try {
      const base = baseName(file.name);
      const groups = plan.groups;
      if (mode === 'single') {
        // Keep the order the pages were typed in; ignore repeats.
        const indices = [...new Set(groups.flatMap((g) => Array.from({ length: g.end - g.start + 1 }, (_, i) => g.start - 1 + i)))];
        const bytes = await extractPages(doc, indices);
        setParts([{ name: `${base}-extracted.pdf`, blob: pdfBlob(bytes), label: pluralize(indices.length, 'page'), pages: indices.length }]);
      } else {
        const out: Omit<Part, 'name'>[] = [];
        const names: string[] = [];
        for (let gi = 0; gi < groups.length; gi++) {
          const g = groups[gi];
          const indices = Array.from({ length: g.end - g.start + 1 }, (_, i) => g.start - 1 + i);
          const bytes = await extractPages(doc, indices);
          out.push({ blob: pdfBlob(bytes), label: rangeLabel(g.start, g.end), pages: indices.length });
          names.push(`${base}-${g.start === g.end ? `page-${g.start}` : `pages-${g.start}-${g.end}`}.pdf`);
          setProgress((gi + 1) / groups.length);
          if (gi % 20 === 19) await new Promise((r) => setTimeout(r)); // keep the page responsive
        }
        const unique = uniqueNames(names);
        setParts(out.map((p, i) => ({ ...p, name: unique[i] })));
      }
    } catch {
      setError('The PDF could not be split. The file may be damaged.');
    } finally {
      setBusy(false);
    }
  };

  const downloadZip = async () => {
    if (!parts || !file) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      parts.forEach((p) => zip.file(p.name, p.blob));
      downloadBlob(await zip.generateAsync({ type: 'blob' }), `${baseName(file.name)}-split.zip`);
    } catch {
      setError('The ZIP file could not be created. Try downloading the files one by one.');
    } finally {
      setZipping(false);
    }
  };

  const outputs = mode === 'single' ? (plan.groups.length ? 1 : 0) : plan.groups.length;

  return (
    <div className="card space-y-5 p-4 sm:p-6">
      {!file ? (
        <>
          <FileUploader rule={PDF_RULE} onFiles={onFile} />
          {error && <ErrorMessage>{error}</ErrorMessage>}
        </>
      ) : loading ? (
        <LoadingState label="Reading PDF…" />
      ) : (
        <>
          <div className="flex items-center gap-3 rounded-xl border border-line p-3">
            <FileText className="size-6 shrink-0 text-red-500" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted">{formatBytes(file.size)} · <strong className="text-fg">{pluralize(pageCount, 'page')}</strong></p>
            </div>
            <Button size="sm" variant="ghost" onClick={reset} aria-label="Remove file" disabled={busy}><X className="size-4" /></Button>
          </div>

          <Segmented
            label="How to split"
            value={mode}
            onChange={(m) => { setMode(m); setParts(null); setError(null); }}
            options={[
              { value: 'ranges', label: 'One file per range' },
              { value: 'single', label: 'Extract into one file' },
              { value: 'every', label: 'Every page separately' },
            ]}
          />
          {mode !== 'every' && (
            <div>
              <label htmlFor="ranges" className="label">Page ranges</label>
              <input
                id="ranges"
                className={cn('input font-mono', plan.error && 'border-red-400')}
                value={ranges}
                onChange={(e) => { setRanges(e.target.value); setParts(null); }}
                placeholder="e.g. 1-3, 5, 8-10"
                aria-invalid={!!plan.error}
                aria-describedby="ranges-help"
                inputMode="text"
                autoComplete="off"
              />
              <p id="ranges-help" className="mt-1.5 text-xs text-muted">
                Separate with commas. Use “8-” for page 8 to the end. Pages 1–{pageCount}.
                {mode === 'single' && ' Pages are added in the order you type them.'}
              </p>
            </div>
          )}

          <div aria-live="polite" className="text-sm">
            {plan.error ? (
              <p className="text-red-600 dark:text-red-400">{plan.error}</p>
            ) : (
              <p className="text-muted">
                Will create <strong className="text-fg">{pluralize(outputs, 'PDF file')}</strong>
                {mode !== 'single' && plan.groups.length > 0 && plan.groups.length <= 6 && <>: {plan.groups.map((g) => rangeLabel(g.start, g.end)).join(' · ')}</>}
                {mode === 'single' && <> with {pluralize(groupOfPage.size, 'page')}</>}.
              </p>
            )}
          </div>

          {pageCount <= MAX_GRID && (
            <ul className="grid max-h-[420px] grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-2 overflow-y-auto rounded-xl border border-line bg-subtle/60 p-2" aria-label="Page previews">
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => {
                const included = groupOfPage.has(p);
                return (
                  <li key={p} className="text-center">
                    <PdfThumb
                      render={preview.failed ? null : preview.renderThumb}
                      page={p}
                      alt={`Page ${p}`}
                      className={cn('aspect-[3/4] w-full border-2', included ? 'border-accent-500' : 'border-transparent opacity-45')}
                    />
                    <span className={cn('mt-1 block text-[11px] tabular-nums', included ? 'font-semibold text-fg' : 'text-faint')}>
                      {p}
                      {included && mode === 'ranges' && plan.groups.length > 1 && <span className="font-normal text-faint"> · file {groupOfPage.get(p)! + 1}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          {error && <ErrorMessage>{error}</ErrorMessage>}

          {busy && plan.groups.length > 10 && (
            <div className="h-1.5 overflow-hidden rounded-full bg-subtle" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Splitting progress">
              <div className="h-full rounded-full bg-accent-500 transition-all" style={{ width: `${progress * 100}%` }} />
            </div>
          )}

          {parts ? (
            <div className="space-y-3">
              <ResultPanel
                title={parts.length === 1 ? 'Your PDF is ready' : `${parts.length} PDFs are ready`}
                actions={
                  parts.length > 1 ? (
                    <Button variant="primary" onClick={downloadZip} loading={zipping}>{!zipping && <Download className="size-4" />} Download all (ZIP)</Button>
                  ) : (
                    <DownloadButton blob={parts[0].blob} filename={parts[0].name} />
                  )
                }
              >
                {parts.length === 1 ? `${parts[0].label} · ${formatBytes(parts[0].blob.size)}` : 'Download them all as a ZIP, or one at a time below.'}
              </ResultPanel>
              {parts.length > 1 && (
                <ul className="max-h-80 divide-y divide-line overflow-y-auto rounded-xl border border-line">
                  {parts.map((p) => (
                    <li key={p.name} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                      <span className="min-w-0 truncate"><span className="font-medium">{p.label}</span> <span className="text-muted">· {formatBytes(p.blob.size)}</span></span>
                      <DownloadButton blob={p.blob} filename={p.name} size="sm" variant="secondary" label="Download" aria-label={`Download ${p.label}`} />
                    </li>
                  ))}
                </ul>
              )}
              <Button variant="ghost" onClick={() => setParts(null)}>Change pages</Button>
            </div>
          ) : (
            <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={split} loading={busy} disabled={!!plan.error || outputs === 0}>
              {!busy && <Scissors className="size-5" aria-hidden />} {busy ? 'Splitting…' : 'Split PDF'}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
