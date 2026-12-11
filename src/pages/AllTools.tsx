import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, SearchX, Star } from 'lucide-react';
import { Container } from '../components/layout/Layout';
import { Breadcrumbs } from '../components/layout/Breadcrumbs';
import { ToolGrid } from '../components/tools/ToolGrid';
import { EmptyState } from '../components/ui/Feedback';
import { Button } from '../components/ui/Button';
import { categories } from '../data/categories';
import { tools, toolById, toolsInCategory } from '../data/tools';
import { searchTools } from '../lib/search';
import { usePreferences } from '../store/preferences';
import { useSeo } from '../lib/seo';
import { staticPages } from '../config/pages';

export default function AllTools() {
  useSeo(staticPages.allTools(tools.length, categories.length));
  const [query, setQuery] = useState('');
  const favorites = usePreferences((s) => s.favorites).map((id) => toolById[id]).filter(Boolean);
  const results = useMemo(() => (query.trim() ? searchTools(query, 50) : null), [query]);

  return (
    <Container className="pt-6 sm:pt-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'All Tools' }]} />
      <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">All tools</h1>
          <p className="mt-1.5 text-muted">{tools.length} free tools across {categories.length} categories.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tools…"
            aria-label="Filter tools"
            className="input pl-10"
          />
        </div>
      </div>

      <nav aria-label="Categories" className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {categories.map((c) => (
          <a key={c.id} href={`#${c.id}`} className="chip shrink-0">
            <c.icon className="size-4" aria-hidden /> {c.name}
          </a>
        ))}
      </nav>

      {results ? (
        <section className="mt-10" aria-live="polite">
          <h2 className="mb-4 text-lg font-semibold">
            {results.length} {results.length === 1 ? 'result' : 'results'} for “{query.trim()}”
          </h2>
          {results.length ? (
            <ToolGrid tools={results} />
          ) : (
            <div className="card">
              <EmptyState icon={SearchX} title="No matching tools" description="Try another word, or browse the categories below." action={<Button onClick={() => setQuery('')}>Clear filter</Button>} />
            </div>
          )}
        </section>
      ) : (
        <>
          <section className="mt-10">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden /> Favorites
            </h2>
            {favorites.length ? (
              <ToolGrid tools={favorites} />
            ) : (
              <p className="rounded-2xl border border-dashed border-line-strong px-4 py-5 text-sm text-muted">
                Tap the <Star className="inline size-3.5 align-[-2px]" aria-label="star" /> on any tool to keep it here. Favorites are saved in this browser only.
              </p>
            )}
          </section>
          {categories.map((c) => (
            <section key={c.id} id={c.id} className="mt-12 scroll-mt-24">
              <div className="mb-4 flex items-center justify-between gap-4">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <c.icon className="size-5 text-faint" aria-hidden /> {c.name}
                </h2>
                <Link to={`/tools/${c.id}`} className="text-sm font-medium text-muted hover:text-fg">View category</Link>
              </div>
              <ToolGrid tools={toolsInCategory(c.id)} />
            </section>
          ))}
        </>
      )}
    </Container>
  );
}
