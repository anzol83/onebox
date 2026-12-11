/**
 * Brand configuration — the single place to rename the product.
 *
 * Everything user-facing (header, footer, page titles, meta tags, Open Graph, sitemap
 * shells, About/Privacy copy, index.html) reads from here. To rebrand:
 *   1. Edit the values below.
 *   2. Update the logo mark in src/components/ui/Logo.tsx if the icon changes.
 *   3. Run `npm run brand:assets` to regenerate public/og-image.png and the touch icon.
 *   4. Set VITE_SITE_URL to the new domain when it is ready (see README).
 *
 * `storageKey` is intentionally NOT tied to the name: changing it would reset every
 * visitor's saved theme, favorites and recent tools. Only change it deliberately.
 */
export const brand = {
  name: 'ONEBOX',
  /** Full tagline, used in titles and meta descriptions. */
  tagline: 'Everything you need. One place.',
  /** The tagline split for the two-line homepage headline. */
  taglineLead: 'Everything you need.',
  taglineTail: 'One place.',
  /** Default meta description (homepage, social previews). */
  description:
    'Simple, free online tools to write, convert, calculate and get things done. PDF, image, text, developer and writing tools — no registration.',
  /** Short description used in the footer and about copy. */
  summary: 'Free online tools for writing, PDFs, images, text, developers and everyday tasks — no account needed.',
  /** Brand colours used by static assets (favicon, OG image, theme-color). */
  colors: { ink: '#17171a', paper: '#fafaf9', accent: '#3f6ff0', darkBg: '#0f1012' },
  /** localStorage key for preferences. Keep stable across renames (see note above). */
  storageKey: 'onebox:preferences',
} as const;

/** "Page — Brand" title format used for every page except the homepage. */
export function pageTitle(title?: string): string {
  return title ? `${title} — ${brand.name}` : `${brand.name} — ${brand.tagline}`;
}
