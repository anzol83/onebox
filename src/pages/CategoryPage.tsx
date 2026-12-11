import { Link, useParams } from 'react-router-dom';
import { Container } from '../components/layout/Layout';
import { Breadcrumbs } from '../components/layout/Breadcrumbs';
import { ToolGrid } from '../components/tools/ToolGrid';
import { categories, categoryById } from '../data/categories';
import { toolsInCategory } from '../data/tools';
import { useSeo } from '../lib/seo';
import { pluralize } from '../lib/format';
import type { CategoryId } from '../types';
import NotFound from './NotFound';
import { categoryMeta } from '../config/pages';

export default function CategoryPage() {
  const { category: id } = useParams();
  const category = categoryById[id as CategoryId];
  if (!category) return <NotFound />;
  return <CategoryView id={category.id} />;
}

function CategoryView({ id }: { id: CategoryId }) {
  const category = categoryById[id];
  const list = toolsInCategory(id);
  useSeo(categoryMeta(category, list));
  const Icon = category.icon;
  return (
    <Container className="pt-6 sm:pt-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: category.name }]} />
      <header className="mt-5 flex items-start gap-4">
        <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-fg text-bg">
          <Icon className="size-6" aria-hidden />
        </div>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{category.title}</h1>
          <p className="mt-1.5 text-muted">{category.description} {pluralize(list.length, 'tool')}.</p>
        </div>
      </header>
      <div className="mt-8">
        <ToolGrid tools={list} />
      </div>
      <nav aria-label="Other categories" className="mt-14">
        <h2 className="text-lg font-semibold">Other categories</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {categories.filter((c) => c.id !== id).map((c) => (
            <li key={c.id}>
              <Link to={`/tools/${c.id}`} className="chip"><c.icon className="size-4" aria-hidden /> {c.name}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </Container>
  );
}
