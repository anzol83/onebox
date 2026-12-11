import { Link } from 'react-router-dom';
import { ArrowRight, History, Search, ShieldCheck, Star, UserX, Zap } from 'lucide-react';
import { Container } from '../components/layout/Layout';
import { ToolGrid } from '../components/tools/ToolGrid';
import { CategoryCard } from '../components/tools/CategoryCard';
import { ShortcutHint } from '../components/navigation/SearchDialog';
import { categories } from '../data/categories';
import { popularTools, toolById, tools } from '../data/tools';
import { usePreferences } from '../store/preferences';
import { useSearchDialog } from '../store/search';
import { useSeo } from '../lib/seo';
import { brand } from '../config/brand';
import { staticPages } from '../config/pages';

export default function Home() {
  useSeo(staticPages.home());
  const openSearch = useSearchDialog((s) => s.openSearch);
  const recent = usePreferences((s) => s.recent).map((id) => toolById[id]).filter(Boolean);
  const favorites = usePreferences((s) => s.favorites).map((id) => toolById[id]).filter(Boolean);
  const clearRecent = usePreferences((s) => s.clearRecent);

  return (
    <>
      <section className="border-b border-line">
        <Container className="py-16 text-center sm:py-24">
          <h1 className="mx-auto max-w-4xl text-4xl font-semibold tracking-tight sm:text-6xl">
            <span className="block">{brand.taglineLead}</span> <span className="block text-faint">{brand.taglineTail}</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-pretty text-muted">
            Simple, free online tools to help you write, convert, calculate, and get things done.
          </p>
          <div role="search" className="mx-auto mt-9 max-w-xl">
            <button
              type="button"
              id="hero-search"
              onClick={() => openSearch()}
              onKeyDown={(e) => {
                // Start typing right away: printable keys open the search with that character.
                if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey && e.key !== ' ') {
                  e.preventDefault();
                  openSearch(e.key);
                }
              }}
              className="group relative flex h-14 w-full items-center rounded-2xl border border-line bg-surface pr-4 pl-13 text-left text-base text-faint shadow-[0_4px_24px_-8px_rgb(0_0_0/0.12)] transition-colors hover:border-line-strong focus-visible:border-accent-500 focus-visible:ring-4 focus-visible:ring-accent-500/15 focus-visible:outline-none sm:h-16"
            >
              <Search className="pointer-events-none absolute left-5 size-5 text-faint" aria-hidden />
              <span className="flex-1 truncate">Search {tools.length} tools — try “merge pdf” or “resize image”</span>
              <ShortcutHint className="hidden sm:block" />
            </button>
          </div>
          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted">
            <li className="flex items-center gap-1.5"><UserX className="size-4" aria-hidden /> No registration</li>
            <li className="flex items-center gap-1.5"><ShieldCheck className="size-4" aria-hidden /> Files stay on your device</li>
            <li className="flex items-center gap-1.5"><Zap className="size-4" aria-hidden /> Free to use</li>
          </ul>
        </Container>
      </section>

      {favorites.length > 0 && (
        <Container className="pt-14">
          <SectionHeading icon={<Star className="size-4 fill-amber-400 text-amber-400" />} title="Your favorites" />
          <ToolGrid tools={favorites} />
        </Container>
      )}

      {recent.length > 0 && (
        <Container className="pt-14">
          <SectionHeading
            icon={<History className="size-4 text-faint" />}
            title="Recently used"
            action={<button type="button" onClick={clearRecent} className="text-sm text-muted hover:text-fg">Clear history</button>}
          />
          <ul className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
            {recent.map((t) => (
              <li key={t.id} className="shrink-0">
                <Link to={`/tools/${t.category}/${t.slug}`} className="chip">
                  <t.icon className="size-4" aria-hidden /> {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      )}

      <Container className="pt-14">
        <SectionHeading
          title="Popular tools"
          action={
            <Link to="/tools" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-fg">
              View all {tools.length} <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        />
        <ToolGrid tools={popularTools} />
      </Container>

      <Container className="pt-16">
        <SectionHeading title="Browse by category" />
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {categories.map((c) => (
            <li key={c.id}><CategoryCard category={c} /></li>
          ))}
        </ul>
      </Container>
    </>
  );
}

function SectionHeading({ title, action, icon }: { title: string; action?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">{icon}{title}</h2>
      {action}
    </div>
  );
}
