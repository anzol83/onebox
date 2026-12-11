import { useEffect, useState } from 'react';
import { loadImage, MAX_IMAGE_PIXELS } from '../lib/files';

export interface ImageSource {
  img: HTMLImageElement;
  url: string;
  width: number;
  height: number;
}

/** Decodes an image File and exposes it with its natural size. Revokes the object URL on change/unmount. */
export function useImageSource(file: File | null) {
  const [source, setSource] = useState<ImageSource | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setSource(null);
    setError(null);
    if (!file) return;
    let cancelled = false;
    let url: string | null = null;
    setLoading(true);
    loadImage(file)
      .then(({ img, url: u }) => {
        url = u;
        if (cancelled) return URL.revokeObjectURL(u);
        if (img.naturalWidth * img.naturalHeight > MAX_IMAGE_PIXELS) {
          URL.revokeObjectURL(u);
          url = null;
          setError(`This image is too large to edit in the browser (${img.naturalWidth} × ${img.naturalHeight}). Please use an image under 100 megapixels.`);
          return;
        }
        setSource({ img, url: u, width: img.naturalWidth, height: img.naturalHeight });
      })
      .catch((e: Error) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);

  return { source, error, loading };
}
