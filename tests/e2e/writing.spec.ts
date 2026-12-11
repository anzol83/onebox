import { expect, test, type Page } from '@playwright/test';
import { btn, trackErrors } from './helpers';

const UNAVAILABLE = 'This tool is temporarily unavailable. Please try again later.';
const DEV = 'http://localhost:5179'; // dev server wired to the local mock AI provider

test('Word Counter counts live, entirely locally', async ({ page }) => {
  const errs = trackErrors(page);
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto('/tools/writing/word-counter');
  await expect(page.getByLabel('Your text')).toBeVisible();
  await page.waitForLoadState('networkidle');
  requests.length = 0;
  await page.getByLabel('Your text').fill('Pi is 3.14 today. A well-known fact!\n\nSecond paragraph?');
  const stats = page.locator('[aria-live="polite"]').first();
  await expect(stats).toContainText('Words9');
  await expect(stats).toContainText('Sentences3');
  await expect(stats).toContainText('Paragraphs2');
  expect(requests).toEqual([]); // no network traffic while typing
  await btn(page, 'Clear').click();
  await expect(stats).toContainText('Words0');
  errs.expectNone();
});

/** Mocks /api/ai to exercise the UI states without a provider. */
async function mockApi(page: Page, post: (body: Record<string, unknown>) => { status: number; body: unknown }, available = true) {
  const sent: Record<string, unknown>[] = [];
  await page.route('**/api/ai', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { available, maxChars: 200 } });
    const body = route.request().postDataJSON();
    sent.push(body);
    const r = post(body);
    return route.fulfill({ status: r.status, json: r.body });
  });
  return sent;
}

test.describe('AI tools — UI states (mocked API)', () => {
  test('unavailable: plain message, no technical details, action disabled', async ({ page }) => {
    await mockApi(page, () => ({ status: 503, body: {} }), false);
    const actions: Record<string, string> = { paraphraser: 'Paraphrase', 'grammar-checker': 'Check grammar', summarizer: 'Summarize', 'tone-changer': 'Rewrite' };
    for (const [path, action] of Object.entries(actions)) {
      await page.goto(`/tools/writing/${path}`);
      await expect(page.getByText(UNAVAILABLE)).toBeVisible();
      await expect(page.locator('main')).not.toContainText(/API_KEY|OPENAI|ANTHROPIC|environment/i);
      await page.getByLabel(/Your text|Text to check/).fill('hello');
      await expect(btn(page, action)).toBeDisabled();
    }
  });

  test('static hosting without an API shows the unavailable message', async ({ page }) => {
    await page.goto('/tools/writing/summarizer'); // vite preview has no /api route
    await expect(page.getByText(UNAVAILABLE)).toBeVisible();
  });

  test('sends the selected style, shows result, copies and clears', async ({ page }) => {
    const sent = await mockApi(page, (b) => ({ status: 200, body: { task: b.task, option: b.option, output: `Result for ${b.option}`, truncated: false } }));
    await page.goto('/tools/writing/paraphraser');
    await page.getByLabel('Your text').fill('Make this better.');
    await page.getByRole('radio', { name: 'Academic' }).click();
    await btn(page, 'Paraphrase').click();
    await expect(page.getByTestId('ai-output')).toHaveText('Result for academic');
    expect(sent.at(-1)).toEqual({ task: 'paraphrase', text: 'Make this better.', option: 'academic' });
    await page.getByRole('button', { name: 'Copy' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Result for academic');
    // Keyboard shortcut runs it too
    await page.getByRole('radio', { name: 'Casual' }).click();
    await page.getByLabel('Your text').press('Control+Enter');
    await expect(page.getByTestId('ai-output')).toHaveText('Result for casual');
    await page.getByRole('button', { name: 'Clear', exact: true }).last().click();
    await expect(page.getByTestId('ai-output')).toHaveCount(0);
  });

  test('errors are friendly and recoverable; limit enforced client-side', async ({ page }) => {
    let mode = 'rate';
    await mockApi(page, () =>
      mode === 'rate'
        ? { status: 429, body: { error: 'You’re sending requests too quickly. Please wait a minute and try again.', code: 'RATE_LIMIT' } }
        : { status: 200, body: { output: 'ok', truncated: true } },
    );
    await page.goto('/tools/writing/tone-changer');
    await page.getByLabel('Your text').fill('x'.repeat(201));
    await expect(page.getByText(/1 characters over the 200-character limit/)).toBeVisible();
    await expect(btn(page, 'Rewrite')).toBeDisabled();
    await page.getByLabel('Your text').fill('hello');
    await btn(page, 'Rewrite').click();
    await expect(page.getByRole('alert')).toContainText('sending requests too quickly');
    mode = 'ok';
    await btn(page, 'Rewrite').click();
    await expect(page.getByTestId('ai-output')).toHaveText('ok');
    await expect(page.getByText(/may be incomplete/)).toBeVisible();
  });

  test('network failure explains how to recover', async ({ page }) => {
    await page.route('**/api/ai', (route) => (route.request().method() === 'GET' ? route.fulfill({ json: { available: true, maxChars: 1000 } }) : route.abort()));
    await page.goto('/tools/writing/summarizer');
    await page.getByLabel('Your text').fill('hello');
    await btn(page, 'Summarize').click();
    await expect(page.getByRole('alert')).toContainText('Check your internet connection');
  });
});

test.describe('AI tools — full stack against a local MOCK provider (not a real AI model)', () => {
  test('style, tone and length options reach the provider', async ({ page }) => {
    const errs = trackErrors(page);
    const cases = [
      { path: 'paraphraser', option: 'Simple', button: 'Paraphrase', expect: /short sentences/ },
      { path: 'paraphraser', option: 'Humanize', button: 'Paraphrase', expect: /thoughtful person wrote it by hand/ },
      { path: 'tone-changer', option: 'Confident', button: 'Rewrite', expect: /confident: direct and assertive/ },
      { path: 'summarizer', option: 'Short', button: 'Summarize', expect: /1–2 sentences/ },
    ];
    for (const c of cases) {
      await page.goto(`${DEV}/tools/writing/${c.path}`);
      await page.getByLabel('Your text').fill('The quick brown fox.');
      await page.getByRole('radio', { name: c.option }).click();
      await btn(page, c.button).click();
      await expect(page.getByTestId('ai-output')).toContainText('MOCK-RESULT');
      await expect(page.getByTestId('ai-output')).toContainText(c.expect);
      await expect(page.getByTestId('ai-output')).toContainText('input="The quick brown fox."');
    }
    errs.expectNone();
  });

  test('Humanize explains itself honestly', async ({ page }) => {
    await page.goto(`${DEV}/tools/writing/paraphraser`);
    await page.getByRole('radio', { name: 'Humanize' }).click();
    await expect(page.getByText(/no tool can guarantee how AI detectors will score a text/)).toBeVisible();
  });

  test('grammar checker shows corrections and diff', async ({ page }) => {
    await page.goto(`${DEV}/tools/writing/grammar-checker`);
    await page.getByLabel('Text to check').fill('I saw teh cat.');
    await btn(page, 'Check grammar').click();
    await expect(page.getByText('Suggested corrections (1)')).toBeVisible();
    await expect(page.locator('ins').first()).toHaveText('the');
    await page.getByRole('tab', { name: 'Corrected text' }).click();
    await expect(page.getByTestId('ai-output')).toHaveText('I saw the cat.');
    await btn(page, 'Use corrected text').click();
    await expect(page.getByLabel('Text to check')).toHaveValue('I saw the cat.');
    await page.getByLabel('Text to check').fill('All good here.');
    await btn(page, 'Check grammar').click();
    await expect(page.getByText('No grammar or spelling issues were found.')).toBeVisible();
  });

  test('provider failures show a generic message without internal details', async ({ page }) => {
    await page.goto(`${DEV}/tools/writing/paraphraser`);
    await page.getByLabel('Your text').fill('please [fail]');
    await btn(page, 'Paraphrase').click();
    await expect(page.getByRole('alert')).toHaveText('Something went wrong while processing your text. Please try again.');
    await expect(page.locator('main')).not.toContainText('internal provider detail');
  });

  test('the browser never sees the provider key', async ({ page }) => {
    const bodies: string[] = [];
    page.on('response', async (r) => {
      if (r.url().includes('/api/ai')) bodies.push(await r.text());
    });
    page.on('request', (r) => bodies.push(JSON.stringify(r.headers()) + (r.postData() ?? '')));
    await page.goto(`${DEV}/tools/writing/tone-changer`);
    await page.getByLabel('Your text').fill('hello');
    await btn(page, 'Rewrite').click();
    await expect(page.getByTestId('ai-output')).toBeVisible();
    expect(bodies.join('\n')).not.toContain('test-key-not-real');
    const scripts = await page.evaluate(() => Array.from(document.scripts).map((s) => s.src));
    for (const src of scripts.filter(Boolean)) expect(await (await page.request.get(src)).text()).not.toContain('test-key-not-real');
  });
});
