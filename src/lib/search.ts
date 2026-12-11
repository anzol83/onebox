import { tools } from '../data/tools';
import { categoryById } from '../data/categories';
import type { Tool } from '../types';

function normalize(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();
}

interface Indexed {
  tool: Tool;
  name: string;
  category: string;
  keywords: string;
  description: string;
}

const index: Indexed[] = tools.map((tool) => ({
  tool,
  name: normalize(tool.name),
  category: normalize(categoryById[tool.category].name),
  keywords: normalize(tool.keywords.join(' ')),
  description: normalize(`${tool.description} ${tool.summary}`),
}));

/** Simple weighted, typo-light local search. No external API. */
export function searchTools(query: string, limit = 24): Tool[] {
  const q = normalize(query);
  if (!q) return [];
  const terms = q.split(' ').filter(Boolean);

  const scored = index
    .map((entry) => {
      let score = 0;
      if (entry.name === q) score += 100;
      if (entry.name.startsWith(q)) score += 40;
      if (entry.name.includes(q)) score += 25;
      if (entry.keywords.includes(q)) score += 20;
      for (const term of terms) {
        const hit =
          (entry.name.includes(term) && 10) ||
          (entry.keywords.includes(term) && 7) ||
          (entry.category.includes(term) && 6) ||
          (entry.description.includes(term) && 3) ||
          0;
        if (!hit) return { entry, score: 0 }; // every term must match somewhere
        score += hit;
      }
      return { entry, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((s) => s.entry.tool);
}
