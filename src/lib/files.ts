export interface FileRule {
  /** Accepted MIME types (exact) — used for validation and the input accept attribute. */
  mimeTypes: string[];
  /** Accepted extensions including the dot, used as a fallback when MIME is missing. */
  extensions: string[];
  /** Maximum size in bytes for each file. */
  maxBytes: number;
  /** Human label like "PDF" or "JPG, PNG or WebP". */
  label: string;
}

export const MB = 1024 * 1024;

export const PDF_RULE: FileRule = {
  mimeTypes: ['application/pdf'],
  extensions: ['.pdf'],
  maxBytes: 100 * MB,
  label: 'PDF',
};

export const IMAGE_RULE: FileRule = {
  mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  extensions: ['.jpg', '.jpeg', '.png', '.webp'],
  maxBytes: 30 * MB,
  label: 'JPG, PNG or WebP',
};

export function acceptAttr(rule: FileRule): string {
  return [...rule.mimeTypes, ...rule.extensions].join(',');
}

/** Returns an error message, or null if the file is acceptable. */
export function validateFile(file: File, rule: FileRule): string | null {
  const name = file.name.toLowerCase();
  const typeOk = rule.mimeTypes.includes(file.type) || rule.extensions.some((ext) => name.endsWith(ext));
  if (!typeOk) return `“${file.name}” is not a supported file. Please choose ${rule.label}.`;
  if (file.size === 0) return `“${file.name}” is empty.`;
  if (file.size > rule.maxBytes) {
    return `“${file.name}” is too large. The limit is ${Math.round(rule.maxBytes / MB)} MB per file.`;
  }
  return null;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser a moment to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function baseName(filename: string): string {
  const leaf = filename.split(/[\\/]/).pop() ?? '';
  const i = leaf.lastIndexOf('.');
  const stem = (i > 0 ? leaf.slice(0, i) : leaf)
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\-_ ]+/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return stem || 'file';
}

/** Creates a short random id for list keys. */
export function uid(): string {
  return crypto.randomUUID();
}

/** Loads an image file into an HTMLImageElement. Caller must revoke `url` when finished. */
export function loadImage(file: Blob): Promise<{ img: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This image could not be read. It may be corrupted or in an unsupported format.'));
    };
    img.src = url;
  });
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Your browser could not create this image. It may be too large — try smaller dimensions.'))), type, quality);
  });
}

/** Feature-detects whether the browser can actually *encode* a given image type. */
const encodeSupport = new Map<string, boolean>();
export function canEncode(type: string): boolean {
  if (encodeSupport.has(type)) return encodeSupport.get(type)!;
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  const ok = c.toDataURL(type).startsWith(`data:${type}`);
  encodeSupport.set(type, ok);
  return ok;
}

export const FORMAT_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

/** Makes file names unique by appending -2, -3… to repeats (used for multi-file outputs and ZIPs). */
export function uniqueNames(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const n = (seen.get(name) ?? 0) + 1;
    seen.set(name, n);
    if (n === 1) return name;
    const dot = name.lastIndexOf('.');
    return dot > 0 ? `${name.slice(0, dot)}-${n}${name.slice(dot)}` : `${name}-${n}`;
  });
}

/** File extension for an encoded image blob, based on what the browser actually produced. */
export function extFor(blob: Blob, fallback = 'png'): string {
  return FORMAT_EXT[blob.type] ?? fallback;
}

/**
 * Largest canvas area (in pixels) we allow. iOS Safari's limit is about 16.7 million pixels;
 * desktop browsers allow more, but staying under this keeps results reliable everywhere.
 */
export const MAX_CANVAS_PIXELS = 16_000_000;
/** Largest decoded image we accept for editing (pixels). */
export const MAX_IMAGE_PIXELS = 100_000_000;
