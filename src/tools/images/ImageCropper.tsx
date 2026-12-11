import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Crop as CropIcon, RotateCcw } from 'lucide-react';
import { FileUploader } from '../../components/tools/FileUploader';
import { ImageFileBar, ImagePreview } from '../../components/tools/ImageFileBar';
import { ResultPanel } from '../../components/tools/ResultPanel';
import { Button } from '../../components/ui/Button';
import { DownloadButton } from '../../components/ui/DownloadButton';
import { Segmented } from '../../components/ui/Segmented';
import { ErrorMessage, LoadingState } from '../../components/ui/Feedback';
import { useImageSource } from '../../hooks/useImageSource';
import { useObjectUrl } from '../../hooks/useObjectUrl';
import { IMAGE_RULE, baseName, extFor } from '../../lib/files';
import { drawToCanvas, encodeCanvas, outputTypeFor } from '../../lib/canvas';
import { formatBytes } from '../../lib/format';

type Ratio = 'free' | '1:1' | '4:3' | '16:9';
type Handle = 'nw' | 'ne' | 'sw' | 'se' | 'move';
interface Rect { x: number; y: number; w: number; h: number }

const RATIOS: Record<Ratio, number | null> = { free: null, '1:1': 1, '4:3': 4 / 3, '16:9': 16 / 9 };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Largest centred rectangle with the given ratio (or 80% of the image when free). */
function initialRect(W: number, H: number, ratio: number | null): Rect {
  if (!ratio) {
    const w = Math.round(W * 0.8);
    const h = Math.round(H * 0.8);
    return { x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w, h };
  }
  let w = W;
  let h = w / ratio;
  if (h > H) {
    h = H;
    w = h * ratio;
  }
  w = Math.round(w * 0.9);
  h = Math.round(h * 0.9);
  return { x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w, h };
}

export default function ImageCropper() {
  const [file, setFile] = useState<File | null>(null);
  const { source, error: loadError, loading } = useImageSource(file);
  const [ratioKey, setRatioKey] = useState<Ratio>('free');
  const [rect, setRect] = useState<Rect | null>(null);
  const [scale, setScale] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; w: number; h: number } | null>(null);
  const resultUrl = useObjectUrl(result?.blob);
  const imgRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ handle: Handle; start: Rect; px: number; py: number } | null>(null);

  const ratio = RATIOS[ratioKey];
  const hasRect = rect !== null;
  const W = source?.width ?? 0;
  const H = source?.height ?? 0;
  const minSize = Math.max(8, Math.round(Math.min(W, H) * 0.02));

  useEffect(() => {
    if (source) setRect(initialRect(source.width, source.height, ratio));
    setResult(null);
  }, [source, ratio]);

  // Track how large the image is drawn, to convert between screen and image pixels.
  useLayoutEffect(() => {
    const el = imgRef.current;
    if (!el || !source) return;
    const update = () => el.clientWidth > 0 && setScale(el.clientWidth / source.width);
    update();
    el.addEventListener('load', update);
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      ro.disconnect();
      el.removeEventListener('load', update);
    };
  }, [source, hasRect]);

  const onPointerDown = (handle: Handle) => (e: PointerEvent) => {
    if (!rect) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { handle, start: rect, px: e.clientX, py: e.clientY };
  };

  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dx = (e.clientX - d.px) / scale;
      const dy = (e.clientY - d.py) / scale;
      const s = d.start;
      if (d.handle === 'move') {
        setRect({ ...s, x: Math.round(clamp(s.x + dx, 0, W - s.w)), y: Math.round(clamp(s.y + dy, 0, H - s.h)) });
        setResult(null);
        return;
      }
      const west = d.handle.includes('w');
      const north = d.handle.includes('n');
      const ax = west ? s.x + s.w : s.x; // fixed anchor = opposite corner
      const ay = north ? s.y + s.h : s.y;
      const maxW = west ? ax : W - ax;
      const maxH = north ? ay : H - ay;
      // Width/height grow toward the pointer on the dragged side.
      let w = clamp(west ? s.w - dx : s.w + dx, minSize, maxW);
      let h = clamp(north ? s.h - dy : s.h + dy, minSize, maxH);
      if (ratio) {
        h = w / ratio;
        if (h > maxH) {
          h = maxH;
          w = h * ratio;
        }
        if (h < minSize) {
          h = minSize;
          w = h * ratio;
        }
      }
      setRect({
        x: Math.round(west ? ax - w : ax),
        y: Math.round(north ? ay - h : ay),
        w: Math.round(w),
        h: Math.round(h),
      });
      setResult(null);
    },
    [scale, W, H, ratio, minSize],
  );

  const onPointerUp = () => {
    drag.current = null;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!rect) return;
    const step = e.shiftKey ? 10 : 1;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    setRect({ ...rect, x: clamp(rect.x + m[0], 0, W - rect.w), y: clamp(rect.y + m[1], 0, H - rect.h) });
    setResult(null);
  };

  const crop = async () => {
    if (!source || !rect || !file) return;
    setBusy(true);
    setError(null);
    try {
      const type = outputTypeFor(file);
      const canvas = drawToCanvas(source.img, { sx: rect.x, sy: rect.y, sw: rect.w, sh: rect.h, width: rect.w, height: rect.h });
      setResult({ blob: await encodeCanvas(canvas, type, 0.92), w: rect.w, h: rect.h });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The image could not be cropped.');
    } finally {
      setBusy(false);
    }
  };

  const handles: Exclude<Handle, 'move'>[] = ['nw', 'ne', 'sw', 'se'];
  const handlePos: Record<string, string> = {
    nw: '-left-2 -top-2 cursor-nwse-resize',
    ne: '-right-2 -top-2 cursor-nesw-resize',
    sw: '-left-2 -bottom-2 cursor-nesw-resize',
    se: '-right-2 -bottom-2 cursor-nwse-resize',
  };

  return (
    <div className="card space-y-5 p-4 sm:p-6">
      {!file ? (
        <FileUploader rule={IMAGE_RULE} onFiles={([f]) => setFile(f)} />
      ) : loading ? (
        <LoadingState label="Loading image…" />
      ) : (
        <>
          <ImageFileBar file={file} width={W || undefined} height={H || undefined} onRemove={() => { setFile(null); setResult(null); setRect(null); }} />
          {loadError && <ErrorMessage>{loadError}</ErrorMessage>}
          {source && rect && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <Segmented label="Aspect ratio" value={ratioKey} onChange={setRatioKey} options={[{ value: 'free', label: 'Free' }, { value: '1:1', label: '1:1' }, { value: '4:3', label: '4:3' }, { value: '16:9', label: '16:9' }]} />
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted tabular-nums" aria-live="polite">{rect.w} × {rect.h} px</span>
                  <Button size="sm" variant="ghost" onClick={() => { setRect(initialRect(W, H, ratio)); setResult(null); }}>
                    <RotateCcw className="size-4" aria-hidden /> Reset
                  </Button>
                </div>
              </div>

              <div className="checker flex justify-center overflow-hidden rounded-xl border border-line p-2 sm:p-4">
                <div className="relative touch-none select-none" onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
                  <img ref={imgRef} src={source.url} alt="Image to crop" draggable={false} className="block max-h-[60vh] max-w-full" />
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label="Crop selection. Drag to move, use arrow keys to nudge."
                    aria-valuetext={`${rect.w} by ${rect.h} pixels at ${rect.x}, ${rect.y}`}
                    onKeyDown={onKeyDown}
                    onPointerDown={onPointerDown('move')}
                    className="absolute cursor-move border-2 border-white shadow-[0_0_0_9999px_rgb(0_0_0/0.55)] outline-none focus-visible:border-accent-400"
                    style={{ left: rect.x * scale, top: rect.y * scale, width: rect.w * scale, height: rect.h * scale }}
                  >
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                      {Array.from({ length: 9 }, (_, i) => <div key={i} className="border border-white/25" />)}
                    </div>
                    {handles.map((h) => (
                      <span
                        key={h}
                        onPointerDown={onPointerDown(h)}
                        className={`absolute size-4 rounded-full border-2 border-white bg-accent-500 shadow ${handlePos[h]} sm:size-3.5`}
                        aria-hidden
                      />
                    ))}
                  </div>
                </div>
              </div>

              {error && <ErrorMessage>{error}</ErrorMessage>}
              {result ? (
                <div className="space-y-4">
                  <div className="mx-auto max-w-sm"><ImagePreview src={resultUrl} alt="Cropped result" caption={`${result.w} × ${result.h} px · ${formatBytes(result.blob.size)}`} /></div>
                  <ResultPanel title="Image cropped" actions={<DownloadButton blob={result.blob} filename={`${baseName(file.name)}-cropped.${extFor(result.blob, 'png')}`} />}>
                    {result.w} × {result.h} px
                  </ResultPanel>
                </div>
              ) : (
                <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={crop} loading={busy}>
                  {!busy && <CropIcon className="size-5" aria-hidden />} Crop image
                </Button>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
