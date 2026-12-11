import { ImageIcon, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { formatBytes } from '../../lib/format';

export function ImageFileBar({ file, width, height, onRemove }: { file: File; width?: number; height?: number; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line p-3">
      <ImageIcon className="size-6 shrink-0 text-accent-500" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{file.name}</p>
        <p className="text-xs text-muted">
          {formatBytes(file.size)}
          {width ? ` · ${width} × ${height} px` : ''}
        </p>
      </div>
      <Button size="sm" variant="ghost" onClick={onRemove} aria-label="Remove image"><X className="size-4" /></Button>
    </div>
  );
}

export function ImagePreview({ src, alt, caption }: { src: string | null; alt: string; caption?: string }) {
  return (
    <figure className="min-w-0">
      <div className="checker grid aspect-[4/3] place-items-center overflow-hidden rounded-xl border border-line">
        {src ? <img src={src} alt={alt} className="max-h-full max-w-full object-contain" /> : <span className="text-sm text-faint">No preview</span>}
      </div>
      {caption && <figcaption className="mt-2 text-center text-xs text-muted">{caption}</figcaption>}
    </figure>
  );
}
