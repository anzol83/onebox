import { brand, pageTitle } from './brand';
import type { Category, Tool } from '../types';

/**
 * Title and meta description for every page, in one place. Used by the pages at runtime
 * and by scripts/generate-seo.mjs to pre-render static HTML shells and the sitemap.
 */
export interface PageMeta {
  path: string;
  /** Full document title. */
  title: string;
  description: string;
}

export const staticPages = {
  home: (): PageMeta => ({ path: '/', title: pageTitle(), description: brand.description }),
  allTools: (count: number, categoryCount: number): PageMeta => ({
    path: '/tools',
    title: pageTitle('All Tools'),
    description: `Browse all ${count} free ${brand.name} tools across ${categoryCount} categories: writing, PDF, images, text, developer and everyday tasks.`,
  }),
  about: (): PageMeta => ({
    path: '/about',
    title: pageTitle('About'),
    description: `${brand.name} is a free online toolbox for writing, PDFs, images, text, developers and everyday tasks — no account required.`,
  }),
  privacy: (): PageMeta => ({
    path: '/privacy',
    title: pageTitle('Privacy Policy'),
    description: `How ${brand.name} handles your files, text and browser data. Most tools run entirely in your browser.`,
  }),
  notFound: (): PageMeta => ({ path: '/404', title: pageTitle('Page not found'), description: 'The page you were looking for does not exist.' }),
};

export function categoryMeta(category: Category, tools: Tool[]): PageMeta {
  return {
    path: `/tools/${category.id}`,
    title: pageTitle(category.title.replace(/ tools$/, ' Tools')),
    description: `Free online ${category.title.toLowerCase()}: ${tools.map((t) => t.name).join(', ')}. ${category.description}`,
  };
}

export function toolMeta(tool: Tool): PageMeta {
  return { path: `/tools/${tool.category}/${tool.slug}`, title: pageTitle(tool.name), description: tool.summary };
}
