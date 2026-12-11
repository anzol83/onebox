import { Download } from 'lucide-react';
import { Button, type ButtonProps } from './Button';
import { downloadBlob } from '../../lib/files';

interface Props extends Omit<ButtonProps, 'onClick'> {
  blob: Blob | null | undefined;
  filename: string;
  label?: string;
}

export function DownloadButton({ blob, filename, label = 'Download', variant = 'primary', size = 'md', ...rest }: Props) {
  return (
    <Button variant={variant} size={size} disabled={!blob} onClick={() => blob && downloadBlob(blob, filename)} {...rest}>
      <Download className="size-4" aria-hidden />
      {label}
    </Button>
  );
}
