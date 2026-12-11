import { useEffect, useRef, useState } from 'react';
import { FileText } from 'lucide-react';
import { cn } from '../../lib/cn';

/** Lazily renders a PDF page thumbnail when it scrolls into view. */
export function PdfThumb({
  render, page, className, alt, width = 120,
}: {
  render: ((page: number, width?: number) => Promise<string | null>) | null;
  page: number;
  width?: number;
  className?: string;
  alt: string;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSrc(null);
    const el = ref.current;
    if (!el || !render) return;
    let alive = true;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          render(page, width).then((url) => alive && setSrc(url));
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [render, page, width]);

  return (
    <div ref={ref} className={cn('grid shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-white', className)}>
      {src ? <img src={src} alt={alt} className="h-full w-full object-contain" /> : <FileText className="size-5 text-faint" aria-hidden />}
    </div>
  );
}
