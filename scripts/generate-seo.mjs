// Post-build step: writes sitemap.xml, robots.txt and a pre-filled HTML shell for every
// route so crawlers and link previews see the right title, description and canonical URL
// before JavaScript runs. Titles and descriptions come from src/config/pages.ts and the
// tool registry, so there is no duplicated metadata.
import { createServer, loadEnv } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const root = process.cwd();
const dist = join(root, 'dist');
const env = { ...loadEnv('production', root, ''), ...process.env };
const site = (env.VITE_SITE_URL || 'https://onebox.example.com').replace(/\/$/, '');
if (!env.VITE_SITE_URL) console.warn('[seo] VITE_SITE_URL is not set — using placeholder', site);

const server = await createServer({ root, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const { tools } = await server.ssrLoadModule('/src/data/tools.ts');
  const { categories } = await server.ssrLoadModule('/src/data/categories.ts');
  const { staticPages, categoryMeta, toolMeta } = await server.ssrLoadModule('/src/config/pages.ts');

  const routes = [
    { ...staticPages.home(), priority: '1.0' },
    { ...staticPages.allTools(tools.length, categories.length), priority: '0.9' },
    ...categories.map((c) => ({ ...categoryMeta(c, tools.filter((t) => t.category === c.id)), priority: '0.8' })),
    ...tools.map((t) => ({ ...toolMeta(t), priority: '0.8' })),
    { ...staticPages.about(), priority: '0.4' },
    { ...staticPages.privacy(), priority: '0.3' },
  ];

  const today = new Date().toISOString().slice(0, 10);
  await writeFile(
    join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes
      .map((r) => `  <url><loc>${site}${r.path}</loc><lastmod>${today}</lastmod><priority>${r.priority}</priority></url>`)
      .join('\n')}\n</urlset>\n`,
  );
  await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${site}/sitemap.xml\n`);

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const shell = await readFile(join(dist, 'index.html'), 'utf8');
  const must = (html, re, label) => {
    if (!re.test(html)) throw new Error(`[seo] index.html is missing ${label}`);
  };
  must(shell, /<title>[^<]*<\/title>/, '<title>');
  must(shell, /<meta name="description" content="[^"]*" \/>/, 'meta description');

  for (const r of routes) {
    const url = `${site}${r.path}`;
    const html = shell
      .replace(/<title>[^<]*<\/title>/, `<title>${esc(r.title)}</title>`)
      .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(r.description)}" />`)
      .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(r.title)}" />\n    <meta property="og:url" content="${url}" />`)
      .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(r.description)}" />`)
      .replace(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${site}/og-image.png" />`)
      .replace('</head>', `  <link rel="canonical" href="${url}" />\n  </head>`);
    // On Vercel, cleanUrls serves /tools/pdf/merge-pdf from tools/pdf/merge-pdf.html
    const file = r.path === '/' ? join(dist, 'index.html') : join(dist, `${r.path.slice(1)}.html`);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, html);
  }
  console.log(`[seo] wrote sitemap.xml (${routes.length} URLs), robots.txt and ${routes.length} route shells`);
} finally {
  await server.close();
}
