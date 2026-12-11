# ONEBOX

**Everything you need. One place.**

ONEBOX is a free online toolbox: 24 tools for writing, PDFs, images, text, developers and everyday tasks. There's no account to create and no fake output. 20 tools run entirely in the browser. The 4 AI writing tools use a server endpoint, so provider keys never reach the browser.

> The product name, tagline and logo are centralised in `src/config/brand.ts` so the brand can be changed later. See [Renaming the brand](#renaming-the-brand).

## Tools

| Category | Tool | Processing |
|---|---|---|
| Writing | AI Paraphraser (Standard, Professional, Simple, Academic, Casual, Humanize) | Cloud AI |
| | Grammar Checker (changes highlighted + itemised corrections) | Cloud AI |
| | Text Summarizer (Short, Medium, Detailed) | Cloud AI |
| | Tone Changer (Professional, Friendly, Formal, Casual, Confident) | Cloud AI |
| | Word Counter (words, characters, sentences, paragraphs, reading/speaking time) | Browser |
| PDF | Merge PDF (page-1 previews, drag or arrow reordering, up to 50 files / 300 MB) | Browser |
| | Split PDF (ranges, extract to one file, every page; page previews; ZIP download) | Browser |
| | Compress PDF (lossless optimise, or rasterise at 150/100 DPI with a quality preview) | Browser |
| | Images to PDF (A4 / Letter / fit; auto, portrait or landscape; margins; EXIF rotation) | Browser |
| Images | Image Compressor (quality, optional max dimension) | Browser |
| | Image Resizer (aspect lock, % presets, 16 MP output cap) | Browser |
| | Image Converter (PNG / JPEG / WebP, only formats the browser can encode) | Browser |
| | Image Cropper (Free / 1:1 / 4:3 / 16:9, mouse, touch and keyboard) | Browser |
| Text | Case Converter · Text Cleaner · Text Diff Checker | Browser |
| Developer | JSON Formatter (keeps big numbers exact) · Base64 · UUID v4 · URL Encoder/Decoder | Browser |
| Everyday | QR Code Generator · Password Generator · Percentage Calculator · Age Calculator | Browser |

**What the tools guarantee**
- The compressors never claim a reduction they didn't achieve. If the output isn't smaller, there's no download button and the tool explains why.
- If no AI provider is configured, the AI tools say *"This tool is temporarily unavailable. Please try again later."* and nothing else.
- Every tool page says whether it runs in the browser or uses a cloud AI service.

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · Zustand · Lucide · pdf-lib · PDF.js · browser-image-compression · jsdiff · qrcode · JSZip. The AI endpoint is a Vercel Function written with Web-standard `Request`/`Response`, so it needs no runtime dependencies.

## Getting started

Requires Node.js 20.19+ (22 LTS recommended).

```bash
npm install
cp .env.example .env.local   # add a provider key to enable the AI tools
npm run dev                  # http://localhost:5173 (serves /api/ai too)
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server, including the AI endpoint |
| `npm run typecheck` | TypeScript checks for the app, API, scripts and tests |
| `npm run build` | Type check → production build → sitemap, robots.txt and per-route HTML shells |
| `npm run preview` | Serve `dist/` with production security headers (no `/api`) |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Build, then run the browser tests (Playwright) |
| `npm run test:all` | Type check, unit tests and browser tests |
| `npm run brand:assets` | Regenerate the favicon, OG image and touch icon from the brand config |

### Browser tests

`npm run test:e2e` starts three things: `vite preview` with production headers, a local mock AI provider, and a dev server wired to that mock. It runs every tool against real sample files in `tests/fixtures` and checks the actual output: page order and sizes inside the PDFs, image dimensions and formats, QR codes decoded with jsQR, and ZIP contents. It also covers responsive layouts at 320–1440 px, accessibility (axe) in light and dark themes, and CSP and console errors.

The tests use Playwright's Chromium. To use an installed Chrome instead, set `PW_CHROMIUM_PATH=/path/to/chrome`. If Chromium isn't installed yet, run `npx playwright install chromium`.

> The AI browser tests use a **mock provider** that echoes its instructions back. They prove the wiring works (UI → API → provider, with the selected options passed through), not the quality of real AI output. Test with a real key before launch (see below).

## AI provider configuration

Set these in the server environment (Vercel → Project → Settings → Environment Variables). See `.env.example`.

| Variable | Description |
|---|---|
| `AI_PROVIDER` | `openai` or `anthropic`. Optional if only one key is set |
| `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL` | OpenAI or any OpenAI-compatible API |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `ANTHROPIC_BASE_URL` | Anthropic |
| `AI_MAX_INPUT_CHARS` | Per-request character limit (default 12,000). The UI reads it from `GET /api/ai` |

How the endpoint behaves (`api/_lib/ai.ts`):
- **Keys are server-only.** The browser only sees `{ available, maxChars }`. Error responses are fixed, plain-language messages. Upstream errors, model names and environment details are never returned.
- **Validation.** The body must be JSON (512 KB cap). Task, option and text are checked against allow-lists, and empty or over-limit text is rejected.
- **Timeouts.** Requests to the provider time out after 45 s, and the browser gives up after 55 s with a retry message. `vercel.json` sets `maxDuration: 60`.
- **Rate limit.** 15 requests per minute and 300 per day per IP. Invalid requests don't count against the limit. ⚠️ Counts live in memory per server instance, so this is a safeguard, not a global quota. For a strict limit, add a Vercel Firewall rate-limit rule on `/api/ai`.
- **Prompts.** Each style, tone and length has its own instruction. User text is fenced in `<text>` tags and treated as content, not instructions. Output is capped at 4,096 tokens, and truncated results are flagged to the user.
- **Humanize style.** It runs at a higher temperature (0.9) for more varied wording. If the draft contains phrases typical of AI text (listed in `AI_TELLS`) that weren't in the user's original, the endpoint makes one extra revision call to remove them, so a Humanize request can cost up to 2 provider calls. The UI states that results with AI detectors can't be guaranteed.
- **Logging.** Errors are logged with the provider name, task and status only. The user's text is never logged.

**Before launch, try each AI tool with your real key**, checking the styles and tones, a long text and a non-English text. Only the mock provider has been tested so far.

## Security & privacy

- **Content-Security-Policy:** no inline or remote scripts, no `eval`, and `connect-src 'self'`. It's defined once in `security-headers.json` and used by both `vercel.json` and `vite preview`; a unit test keeps the two in sync.
- **Other headers:** `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy, `Permissions-Policy` and COOP.
- **Files:** type and size checks on every upload (PDF 100 MB, image 30 MB). There are also caps on file count, total size, decoded megapixels and canvas area. Files are processed in memory, temporary object URLs are revoked, and nothing is uploaded or stored.
- **Output:** no `dangerouslySetInnerHTML`. Text from users and from the AI is rendered as text.
- **Dependencies:** `npm audit` reports 0 vulnerabilities.

## Renaming the brand

1. Edit `src/config/brand.ts`: name, tagline, descriptions and colours. Everything reads from it, including the header, footer, page titles, meta and OG tags, About/Privacy copy, `index.html` and the pre-rendered SEO shells.
2. If the icon changes, update the mark in `src/components/ui/Logo.tsx`.
3. Run `npm run brand:assets` to regenerate `public/favicon.svg`, `og-image.png` and `apple-touch-icon.png`.
4. When the new domain is ready, set `VITE_SITE_URL`. Routes don't change.

`brand.storageKey` (`onebox:preferences`) is deliberately kept separate from the name. Changing it would reset every visitor's theme, favorites and recent tools. A unit test fails if the brand name is hardcoded anywhere in `src/` outside the config.

Page titles and descriptions live in `src/config/pages.ts` (static pages) and `src/data/tools.ts` (tool pages).

## Deployment (Vercel)

1. Import the repo with the **Vite** preset. Build command: `npm run build`. Output directory: `dist`.
2. Set `VITE_SITE_URL` and one AI provider key.
3. Deploy. `cleanUrls` serves each pre-rendered route shell (`/tools/pdf/merge-pdf` → `tools/pdf/merge-pdf.html`), and everything else falls back to the SPA.

## Project structure

```
api/                 Vercel Function + framework-free AI handler (api/_lib/ai.ts)
scripts/             SEO generator, brand asset generator
security-headers.json  Single source for CSP and security headers
src/config/          brand.ts (rename here), pages.ts (page titles & descriptions)
src/components/      layout, navigation, tools (ToolLayout, FileUploader, SortableList, PdfThumb…), ui
src/data/            tools.ts (central registry), categories.ts
src/hooks/           useAi, usePdfPreview, useImageSource, useObjectUrl, useTheme
src/lib/             Pure, unit-tested logic: pdf, json, encoding, textTransforms, password, date, number, files…
src/tools/<category>/  One lazy-loaded module per tool
tests/unit/          Vitest: logic, PDF processing, AI endpoint, config/brand/CSP guards
tests/e2e/           Playwright: every tool with real files, responsive, accessibility, security
tests/fixtures/      Sample images and PDFs (incl. EXIF-rotated, CMYK, 16-bit, encrypted, corrupt)
```

## Known limitations

- **Compress PDF:** lossless mode only restructures the file, so savings depend on how the PDF was built. Image modes make text unselectable, remove links, bookmarks and forms, and are limited to 300 pages.
- **Encrypted PDFs** are rejected with an explanation in every PDF tool.
- **Merge PDF** keeps pages and their content. Bookmarks and document-level form data from the source files aren't merged.
- **Image formats:** HEIC, AVIF, GIF and TIFF inputs aren't accepted. Image work runs on the main thread, so very large images can briefly pause the page.
- **Browsers:** automated tests run in Chromium only. Firefox and Safari need manual testing (see below).
- **AI rate limiting** is per server instance (see above).
