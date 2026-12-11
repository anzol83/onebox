import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { Category } from '../../types';
import { toolsInCategory } from '../../data/tools';
import { pluralize } from '../../lib/format';

export function CategoryCard({ category }: { category: Category }) {
  const Icon = category.icon;
  const count = toolsInCategory(category.id).length;
  return (
    <Link
      to={`/tools/${category.id}`}
      className="group card flex items-start gap-4 p-4 transition-colors hover:border-line-strong sm:p-5"
    >
      <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-fg text-bg">
        <Icon className="size-5" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">{category.name}</h3>
          <ArrowRight className="size-4 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-fg" aria-hidden />
        </div>
        <p className="mt-1 text-sm text-muted">{category.description}</p>
        <p className="mt-2 text-xs font-medium text-faint">{pluralize(count, 'tool')}</p>
      </div>
    </Link>
  );
}
