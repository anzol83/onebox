import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  findAiTells, HUMANIZE_TEMPERATURE,
  buildSystemPrompt, clientIp, handleAiRequest, OPTIONS, parseGrammarJson, PUBLIC_MESSAGES, RATE_LIMIT, resetRateLimits, statusResponse,
} from '../../api/_lib/ai';

type Call = { url: string; init: RequestInit };
function fakeFetch(reply: (call: Call) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fn = (async (url: string, init: RequestInit) => {
    const call = { url: String(url), init };
    calls.push(call);
    return reply(call);
  }) as unknown as typeof fetch;
  return { fn, calls };
}
const openAiOk = (content: string, finish = 'stop') =>
  new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: finish }] }), { status: 200 });
const OPENAI = { OPENAI_API_KEY: 'sk-test-secret', OPENAI_MODEL: 'test-model' };
const ANTHROPIC = { ANTHROPIC_API_KEY: 'ak-test-secret' };
let ipCounter = 0;
const ip = () => `10.0.0.${++ipCounter}`;

afterEach(() => resetRateLimits());

describe('AI endpoint: availability and secrecy', () => {
  it('returns the public unavailable message and no configuration details when no key is set', async () => {
    const r = await handleAiRequest({ task: 'paraphrase', text: 'hi' }, {});
    expect(r.status).toBe(503);
    expect(r.body.error).toBe('This tool is temporarily unavailable. Please try again later.');
    expect(JSON.stringify(r.body)).not.toMatch(/API_KEY|OPENAI|ANTHROPIC|env/i);
  });
  it('status endpoint exposes availability and limit only', () => {
    expect(statusResponse({})).toEqual({ status: 200, body: { available: false, maxChars: 12000 } });
    const s = statusResponse({ ...OPENAI, AI_MAX_INPUT_CHARS: '5000' });
    expect(s.body).toEqual({ available: true, maxChars: 5000 });
    expect(JSON.stringify(s)).not.toContain('sk-test-secret');
  });
  it('treats an unknown AI_PROVIDER as unavailable', async () => {
    const r = await handleAiRequest({ task: 'paraphrase', text: 'hi' }, { ...OPENAI, AI_PROVIDER: 'nope' });
    expect(r.status).toBe(503);
  });
  it('never returns upstream error text or credentials to the browser', async () => {
    for (const status of [401, 403, 404, 429, 500]) {
      const { fn } = fakeFetch(() => new Response(`{"error":"bad key sk-test-secret at internal-host:1234"}`, { status }));
      const r = await handleAiRequest({ task: 'tone', text: 'hello', option: 'friendly' }, OPENAI, ip(), fn);
      expect(JSON.stringify(r.body)).not.toMatch(/sk-test|internal-host|bad key/);
      expect([PUBLIC_MESSAGES.unavailable, PUBLIC_MESSAGES.failed]).toContain(r.body.error);
    }
  });
});

describe('AI endpoint: validation', () => {
  const env = OPENAI;
  const { fn } = fakeFetch(() => openAiOk('ok'));
  it.each([
    [null, 400], ['string', 400], [[], 400], [{ task: 'hack', text: 'x' }, 400], [{ task: 'paraphrase' }, 400],
    [{ task: 'paraphrase', text: 42 }, 400], [{ task: 'paraphrase', text: '   ' }, 400],
    [{ task: 'paraphrase', text: 'x', option: 'pirate' }, 400], [{ task: 'tone', text: 'x', option: 'academic' }, 400],
    [{ task: 'grammar', text: 'x', option: 'formal' }, 400],
  ])('rejects %j', async (body, status) => {
    const r = await handleAiRequest(body, env, ip(), fn);
    expect(r.status).toBe(status);
    expect(typeof r.body.error).toBe('string');
  });
  it('enforces the character limit', async () => {
    const r = await handleAiRequest({ task: 'summarize', text: 'x'.repeat(101) }, { ...env, AI_MAX_INPUT_CHARS: '100' }, ip(), fn);
    expect(r.status).toBe(413);
    expect(r.body.error).toMatch(/100 characters/);
    const ok = await handleAiRequest({ task: 'summarize', text: 'x'.repeat(100) }, { ...env, AI_MAX_INPUT_CHARS: '100' }, ip(), fn);
    expect(ok.status).toBe(200);
  });
});

describe('AI endpoint: providers', () => {
  it('calls an OpenAI-compatible API with the key only in the server request', async () => {
    const { fn, calls } = fakeFetch(() => openAiOk('Rewritten.'));
    const r = await handleAiRequest({ task: 'paraphrase', text: 'Original text.', option: 'academic' }, { ...OPENAI, OPENAI_BASE_URL: 'https://example.test/v1/' }, ip(), fn);
    expect(r).toEqual({ status: 200, body: { task: 'paraphrase', option: 'academic', output: 'Rewritten.', truncated: false } });
    expect(calls[0].url).toBe('https://example.test/v1/chat/completions');
    const headers = calls[0].init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer sk-test-secret');
    const sent = JSON.parse(String(calls[0].init.body));
    expect(sent.model).toBe('test-model');
    expect(sent.max_tokens).toBeGreaterThan(0);
    expect(sent.messages[1].content).toBe('<text>\nOriginal text.\n</text>');
    expect(sent.messages[0].content).toMatch(/academic/i);
  });
  it('calls Anthropic when configured', async () => {
    const { fn, calls } = fakeFetch(() => new Response(JSON.stringify({ content: [{ type: 'text', text: 'Short summary.' }], stop_reason: 'end_turn' }), { status: 200 }));
    const r = await handleAiRequest({ task: 'summarize', text: 'Long text.', option: 'short' }, ANTHROPIC, ip(), fn);
    expect(r.body.output).toBe('Short summary.');
    expect(calls[0].url).toBe('https://api.anthropic.com/v1/messages');
    expect((calls[0].init.headers as Record<string, string>)['x-api-key']).toBe('ak-test-secret');
    const sent = JSON.parse(String(calls[0].init.body));
    expect(sent.system).toMatch(/1–2 sentences/);
  });
  it('AI_PROVIDER selects the provider when both keys exist', async () => {
    const { fn, calls } = fakeFetch(() => new Response(JSON.stringify({ content: [{ type: 'text', text: 'x' }] }), { status: 200 }));
    await handleAiRequest({ task: 'tone', text: 'hi' }, { ...OPENAI, ...ANTHROPIC, AI_PROVIDER: 'anthropic' }, ip(), fn);
    expect(calls[0].url).toContain('anthropic');
  });
  it('flags truncated output', async () => {
    const { fn } = fakeFetch(() => openAiOk('partial', 'length'));
    const r = await handleAiRequest({ task: 'paraphrase', text: 'x' }, OPENAI, ip(), fn);
    expect(r.body.truncated).toBe(true);
  });
  it('times out slow providers', async () => {
    const { fn } = fakeFetch(({ init }) => new Promise<Response>((_, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
    }));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await handleAiRequest({ task: 'paraphrase', text: 'secret user text' }, OPENAI, ip(), fn, 50);
    expect(r.status).toBe(504);
    expect(r.body.error).toBe(PUBLIC_MESSAGES.timeout);
    expect(spy.mock.calls.flat().join(' ')).not.toContain('secret user text'); // user text is never logged
    spy.mockRestore();
  });
  it('handles network errors and empty output', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const down = fakeFetch(() => Promise.reject(new TypeError('fetch failed')));
    expect((await handleAiRequest({ task: 'tone', text: 'x' }, OPENAI, ip(), down.fn)).status).toBe(502);
    const empty = fakeFetch(() => openAiOk('   '));
    expect((await handleAiRequest({ task: 'tone', text: 'x' }, OPENAI, ip(), empty.fn)).status).toBe(502);
    spy.mockRestore();
  });
});

describe('AI prompts', () => {
  it('humanize style asks for natural wording and bans AI filler phrases', async () => {
    const prompt = buildSystemPrompt('paraphrase', 'human');
    expect(prompt).toMatch(/plain everyday words/);
    expect(prompt).toMatch(/delve/);
    expect(prompt).toMatch(/Do not add new claims/);
    const { fn, calls } = fakeFetch(() => openAiOk('Natural text.'));
    const r = await handleAiRequest({ task: 'paraphrase', text: 'x', option: 'human' }, OPENAI, ip(), fn);
    expect(r.body).toMatchObject({ option: 'human', output: 'Natural text.' });
    expect(JSON.parse(String(calls[0].init.body)).messages[0].content).toMatch(/thoughtful person/);
  });
  it('every style, tone and length produces a different instruction', () => {
    for (const task of ['paraphrase', 'tone', 'summarize'] as const) {
      const prompts = OPTIONS[task].map((o) => buildSystemPrompt(task, o));
      expect(new Set(prompts).size).toBe(OPTIONS[task].length);
    }
  });
  it('prompts guard against instructions inside the text', () => {
    for (const task of ['paraphrase', 'tone', 'summarize', 'grammar'] as const) expect(buildSystemPrompt(task, undefined)).toMatch(/never/);
  });
  it('grammar results are parsed defensively', () => {
    expect(parseGrammarJson('```json\n{"corrected":"Hi.","corrections":[{"original":"hi","suggestion":"Hi.","explanation":"Capital."}]}\n```'))
      .toEqual({ corrected: 'Hi.', corrections: [{ original: 'hi', suggestion: 'Hi.', explanation: 'Capital.' }] });
    expect(parseGrammarJson('Sure! {"corrected":"x"}')).toEqual({ corrected: 'x', corrections: [] });
    expect(parseGrammarJson('no json')).toBeNull();
    expect(parseGrammarJson('{"corrected": 5}')).toBeNull();
  });
  it('grammar endpoint returns parsed corrections', async () => {
    const { fn } = fakeFetch(() => openAiOk('{"corrected":"The cat.","corrections":[{"original":"teh","suggestion":"The","explanation":"Spelling"}]}'));
    const r = await handleAiRequest({ task: 'grammar', text: 'teh cat.' }, OPENAI, ip(), fn);
    expect(r.body).toMatchObject({ corrected: 'The cat.', corrections: [{ original: 'teh' }] });
  });
});

describe('rate limiting', () => {
  it(`allows ${RATE_LIMIT.max} requests per minute per IP, then refuses`, async () => {
    const { fn } = fakeFetch(() => openAiOk('ok'));
    const who = ip();
    for (let i = 0; i < RATE_LIMIT.max; i++) expect((await handleAiRequest({ task: 'tone', text: 'x' }, OPENAI, who, fn)).status).toBe(200);
    const blocked = await handleAiRequest({ task: 'tone', text: 'x' }, OPENAI, who, fn);
    expect(blocked.status).toBe(429);
    expect((await handleAiRequest({ task: 'tone', text: 'x' }, OPENAI, ip(), fn)).status).toBe(200); // other IPs unaffected
  });
  it('invalid requests do not consume quota', async () => {
    const { fn } = fakeFetch(() => openAiOk('ok'));
    const who = ip();
    for (let i = 0; i < 50; i++) await handleAiRequest({ task: 'tone', text: '' }, OPENAI, who, fn);
    expect((await handleAiRequest({ task: 'tone', text: 'x' }, OPENAI, who, fn)).status).toBe(200);
  });
  it('reads the client IP from platform headers', () => {
    const h = (o: Record<string, string>) => (n: string) => o[n] ?? null;
    expect(clientIp(h({ 'x-real-ip': '1.2.3.4', 'x-forwarded-for': '9.9.9.9' }))).toBe('1.2.3.4');
    expect(clientIp(h({ 'x-forwarded-for': '5.6.7.8, 10.0.0.1' }))).toBe('5.6.7.8');
    expect(clientIp(h({}))).toBe('unknown');
  });
});

describe('Humanize', () => {
  it('detects AI-typical phrases, ignoring ones the user wrote themselves', () => {
    expect(findAiTells('Let us delve into this seamless, pivotal tapestry.')).toEqual(['delve', 'tapestry', 'seamless', 'pivotal']);
    expect(findAiTells('We foster a robust realm.', 'The realm of kings')).toEqual([]);
    expect(findAiTells('The Delveton report')).toEqual([]); // whole words only
    expect(findAiTells('It’s important to note that…')).toEqual(['it’s important to note']);
  });
  it('uses a higher temperature and revises drafts that contain AI-typical phrases', async () => {
    const replies = ['Moreover, we must delve into the data.', 'We need to dig into the data.'];
    const { fn, calls } = fakeFetch(() => openAiOk(replies.shift()!));
    const r = await handleAiRequest({ task: 'paraphrase', text: 'Look at the data.', option: 'human' }, OPENAI, ip(), fn);
    expect(r.body.output).toBe('We need to dig into the data.');
    expect(calls).toHaveLength(2);
    expect(JSON.parse(String(calls[0].init.body)).temperature).toBe(HUMANIZE_TEMPERATURE);
    const revise = JSON.parse(String(calls[1].init.body)).messages;
    expect(revise[0].content).toMatch(/"delve"/);
    expect(revise[0].content).toMatch(/"moreover"/);
    expect(revise[1].content).toContain('Moreover, we must delve into the data.');
  });
  it('makes only one call when the draft is already clean', async () => {
    const { fn, calls } = fakeFetch(() => openAiOk('We should look closely at the numbers.'));
    await handleAiRequest({ task: 'paraphrase', text: 'Look at the data.', option: 'human' }, OPENAI, ip(), fn);
    expect(calls).toHaveLength(1);
  });
  it('keeps the first draft if the revision fails', async () => {
    let n = 0;
    const { fn } = fakeFetch(() => (n++ === 0 ? openAiOk('Furthermore, it works.') : new Response('err', { status: 500 })));
    const r = await handleAiRequest({ task: 'paraphrase', text: 'It works.', option: 'human' }, OPENAI, ip(), fn);
    expect(r).toMatchObject({ status: 200, body: { output: 'Furthermore, it works.' } });
  });
  it('other styles keep the default temperature and a single call', async () => {
    const { fn, calls } = fakeFetch(() => openAiOk('Moreover, fine.'));
    await handleAiRequest({ task: 'paraphrase', text: 'x', option: 'casual' }, OPENAI, ip(), fn);
    expect(calls).toHaveLength(1);
    expect(JSON.parse(String(calls[0].init.body)).temperature).toBe(0.4);
  });
});
