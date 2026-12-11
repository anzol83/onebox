import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ErrorMessage, Notice } from '../../components/ui/Feedback';
import { Segmented } from '../../components/ui/Segmented';
import { canCopyImages, copyImage } from '../../lib/clipboard';
import { canvasToBlob, downloadBlob } from '../../lib/files';

type Level = 'L' | 'M' | 'Q' | 'H';

function luminance(hex: string): number {
  const c = hex.replace('#', '').match(/.{2}/g)!.map((x) => {
    const v = parseInt(x, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export default function QrGenerator() {
  const [text, setText] = useState('https://');
  const [fg, setFg] = useState('#111111');
  const [bg, setBg] = useState('#ffffff');
  const [size, setSize] = useState(512);
  const [level, setLevel] = useState<Level>('M');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hasContent = text.trim() !== '' && text.trim() !== 'https://';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasContent) return;
    QRCode.toCanvas(canvas, text, { width: size, margin: 2, errorCorrectionLevel: level, color: { dark: fg, light: bg } })
      .then(() => setError(null))
      .catch((e: Error) => setError(/too big|amount of data/i.test(e.message) ? 'This text is too long to fit in a QR code. Shorten it or lower the error correction level.' : e.message));
  }, [text, fg, bg, size, level, hasContent]);

  const blob = () => canvasToBlob(canvasRef.current!, 'image/png');
  const lowContrast = contrast(fg, bg) < 3;
  const ready = hasContent && !error;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <div className="card space-y-5 p-4 sm:p-6">
        <div>
          <label htmlFor="qr-text" className="label">Text or URL</label>
          <textarea id="qr-text" className="textarea min-h-28" value={text} onChange={(e) => setText(e.target.value)} placeholder="https://example.com" maxLength={2900} />
          <p className="mt-1 text-xs text-faint">{text.length.toLocaleString()} characters</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <ColorField id="qr-fg" label="Foreground" value={fg} onChange={setFg} />
          <ColorField id="qr-bg" label="Background" value={bg} onChange={setBg} />
        </div>
        {lowContrast && <Notice tone="warning">These colours have low contrast, so some phones may not be able to scan the code.</Notice>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="qr-size" className="label">Size: {size} px</label>
            <input id="qr-size" type="range" min={128} max={1024} step={32} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full accent-accent-500" />
          </div>
          <Segmented label="Error correction" value={level} onChange={setLevel} options={[{ value: 'L', label: 'L' }, { value: 'M', label: 'M' }, { value: 'Q', label: 'Q' }, { value: 'H', label: 'H' }]} />
        </div>
      </div>
      <div className="card flex flex-col items-center p-4 sm:p-6">
        <div className="checker grid aspect-square w-full max-w-[320px] place-items-center overflow-hidden rounded-xl border border-line">
          <canvas ref={canvasRef} className={ready ? 'h-full w-full object-contain' : 'hidden'} style={{ imageRendering: 'pixelated' }} aria-label="Generated QR code" role="img" />
          {!hasContent && <p className="px-6 text-center text-sm text-muted">Enter text or a URL to generate a QR code.</p>}
        </div>
        {error && <ErrorMessage className="mt-4 w-full">{error}</ErrorMessage>}
        <div className="mt-5 flex w-full flex-wrap gap-2">
          <Button variant="primary" className="flex-1" disabled={!ready} onClick={async () => downloadBlob(await blob(), 'qr-code.png')}>
            <Download className="size-4" aria-hidden /> Download PNG
          </Button>
          {canCopyImages() && (
            <Button
              className="flex-1"
              disabled={!ready}
              onClick={async () => {
                const ok = await copyImage(await blob());
                setCopied(ok ? 'ok' : 'fail');
                setTimeout(() => setCopied('idle'), 1800);
              }}
            >
              {copied === 'ok' ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
              {copied === 'ok' ? 'Copied' : copied === 'fail' ? 'Copy not allowed' : 'Copy image'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Colour picker + hex field. The hex field accepts partial input while typing. */
function ColorField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const valid = /^#?[0-9a-fA-F]{6}$/.test(draft.trim());
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="flex items-center gap-2">
        <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-line bg-surface p-1" />
        <input
          aria-label={`${label} colour hex code`}
          className={`input font-mono ${valid ? '' : 'border-red-400'}`}
          value={draft}
          maxLength={7}
          spellCheck={false}
          onChange={(e) => {
            const v = e.target.value;
            setDraft(v);
            if (/^#?[0-9a-fA-F]{6}$/.test(v.trim())) onChange(('#' + v.trim().replace('#', '')).toLowerCase());
          }}
          onBlur={() => setDraft(value)}
        />
      </div>
    </div>
  );
}
