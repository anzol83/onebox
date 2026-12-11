/**
 * Vercel Function (Web-standard Request/Response handlers, Node.js runtime).
 * GET  /api/ai → { available, maxChars }  (no configuration details)
 * POST /api/ai → { task, output | corrected+corrections, truncated } or { error, code }
 */
import { clientIp, handleAiRequest, MAX_BODY_BYTES, PUBLIC_MESSAGES, statusResponse } from './_lib/ai.js';

const HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: HEADERS });
}

export function GET(): Response {
  const r = statusResponse(process.env);
  return json(r.status, r.body);
}

export async function POST(request: Request): Promise<Response> {
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) {
    return json(415, { error: PUBLIC_MESSAGES.badRequest, code: 'BAD_REQUEST' });
  }
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > MAX_BODY_BYTES) return json(413, { error: PUBLIC_MESSAGES.badRequest, code: 'TOO_LARGE' });
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return json(413, { error: PUBLIC_MESSAGES.badRequest, code: 'TOO_LARGE' });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: PUBLIC_MESSAGES.badRequest, code: 'BAD_REQUEST' });
  }
  const result = await handleAiRequest(body, process.env, clientIp((n) => request.headers.get(n)));
  return json(result.status, result.body);
}
