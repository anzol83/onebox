import { canvasToBlob } from './files';

export interface DrawOptions {
  sx?: number;
  sy?: number;
  sw?: number;
  sh?: number;
  width: number;
  height: number;
  /** Fill colour for formats without transparency. */
  background?: string;
}

/**
 * Draws (part of) an image to a canvas at the requested size. Large downscales are done in
 * halving steps for noticeably sharper results than a single drawImage call.
 */
export function drawToCanvas(img: CanvasImageSource & { naturalWidth: number; naturalHeight: number }, o: DrawOptions): HTMLCanvasElement {
  const sx = o.sx ?? 0;
  const sy = o.sy ?? 0;
  const sw = o.sw ?? img.naturalWidth;
  const sh = o.sh ?? img.naturalHeight;

  let source: CanvasImageSource = img;
  let cx = sx, cy = sy, cw = sw, ch = sh;
  while (cw / 2 >= o.width && ch / 2 >= o.height) {
    const step = document.createElement('canvas');
    step.width = Math.max(1, Math.round(cw / 2));
    step.height = Math.max(1, Math.round(ch / 2));
    const sctx = step.getContext('2d')!;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(source, cx, cy, cw, ch, 0, 0, step.width, step.height);
    source = step;
    cx = 0; cy = 0; cw = step.width; ch = step.height;
  }

  const canvas = document.createElement('canvas');
  canvas.width = o.width;
  canvas.height = o.height;
  const ctx = canvas.getContext('2d')!;
  if (o.background) {
    ctx.fillStyle = o.background;
    ctx.fillRect(0, 0, o.width, o.height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, cx, cy, cw, ch, 0, 0, o.width, o.height);
  return canvas;
}

export async function encodeCanvas(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  const blob = await canvasToBlob(canvas, type, type === 'image/png' ? undefined : quality);
  canvas.width = canvas.height = 0; // free memory
  return blob;
}

/** Picks an output type the browser can encode, preferring the source type. */
export function outputTypeFor(file: File): string {
  if (['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return file.type;
  if (/\.png$/i.test(file.name)) return 'image/png';
  if (/\.webp$/i.test(file.name)) return 'image/webp';
  return 'image/jpeg';
}
