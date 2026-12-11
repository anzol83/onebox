export type AiTask = 'paraphrase' | 'grammar' | 'summarize' | 'tone';

export class AiError extends Error {
  constructor(message: string, public code: string) {
    super(message);
  }
}

/** Fallback limit; the server reports its configured limit via GET /api/ai. */
export const DEFAULT_AI_MAX_CHARS = 12000;
const CLIENT_TIMEOUT_MS = 55_000;

export interface AiStatus {
  available: boolean | null; // null = could not determine (e.g. offline); let the user try
  maxChars: number;
}

let statusPromise: Promise<AiStatus> | null = null;

/** Asks the server whether the AI service is available (cached for the session). */
export function getAiStatus(): Promise<AiStatus> {
  statusPromise ??= fetch('/api/ai', { method: 'GET', headers: { Accept: 'application/json' } })
    .then(async (r) => {
      const type = r.headers.get('content-type') ?? '';
      if (!r.ok || !type.includes('application/json')) return { available: false, maxChars: DEFAULT_AI_MAX_CHARS };
      const data = (await r.json()) as { available?: boolean; maxChars?: number };
      return { available: data.available === true, maxChars: Number(data.maxChars) > 0 ? Number(data.maxChars) : DEFAULT_AI_MAX_CHARS };
    })
    .catch(() => {
      statusPromise = null; // retry next time (likely offline)
      return { available: null, maxChars: DEFAULT_AI_MAX_CHARS };
    });
  return statusPromise;
}

/** Calls the server endpoint. Provider credentials live only on the server. */
export async function requestAi<T>(payload: { task: AiTask; text: string; option?: string }, signal?: AbortSignal): Promise<T> {
  const timeout = AbortSignal.timeout(CLIENT_TIMEOUT_MS);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let res: Response;
  try {
    res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: combined,
    });
  } catch (e) {
    if (signal?.aborted) throw e;
    if (timeout.aborted) throw new AiError('This is taking longer than expected. Please try again, or try a shorter text.', 'TIMEOUT');
    throw new AiError('Could not connect. Check your internet connection and try again.', 'NETWORK');
  }
  const type = res.headers.get('content-type') ?? '';
  if (!type.includes('application/json')) {
    // No API on this deployment (e.g. static hosting) or an unexpected gateway page.
    throw new AiError('This tool is temporarily unavailable. Please try again later.', res.status === 404 || res.status === 405 ? 'UNAVAILABLE' : 'BAD_RESPONSE');
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const code = String(data.code ?? 'ERROR');
    const message = typeof data.error === 'string' && data.error ? data.error : 'Something went wrong. Please try again.';
    throw new AiError(message, code);
  }
  return data as T;
}
