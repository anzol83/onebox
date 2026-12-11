import { Suspense, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Cloud, ShieldCheck } from 'lucide-react';
import type { Tool } from '../../types';
import { categoryById } from '../../data/categories';
import { toolById } from '../../data/tools';
import { Container } from '../layout/Layout';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import { FavoriteButton } from './FavoriteButton';
import { ToolCard } from './ToolCard';
import { LoadingState } from '../ui/Feedback';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { brand } from '../../config/brand';

export function ProcessingBadge({ tool }: { tool: Tool }) {
  return tool.processing === 'local' ? (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
      <ShieldCheck className="size-3.5" aria-hidden /> Runs in your browser
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
      <Cloud className="size-3.5" aria-hidden /> Processed by a cloud AI service
    </span>
  );
}

/** Consistent page frame for every tool: breadcrumb, header, interface, instructions, privacy, related tools. */
export function ToolLayout({ tool, children }: { tool: Tool; children?: ReactNode }) {
  const category = categoryById[tool.category];
  const ToolComponent = tool.component;
  const related = tool.related.map((id) => toolById[id]).filter(Boolean);

  return (
    <Container className="pt-6 sm:pt-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: category.name, to: `/tools/${category.id}` }, { label: tool.name }]} />

      <header className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <div className="grid size-12 shrink-0 place-items-center rounded-2xl border border-line bg-surface shadow-sm">
            <tool.icon className="size-6" aria-hidden />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tool.name}</h1>
            <p className="mt-1.5 max-w-2xl text-muted">{tool.description}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <ProcessingBadge tool={tool} />
          <FavoriteButton toolId={tool.id} toolName={tool.name} withLabel />
        </div>
      </header>

      <section aria-label={`${tool.name} tool`} className="mt-6 sm:mt-8">
        <ErrorBoundary>
          <Suspense fallback={<div className="card"><LoadingState label="Loading tool…" className="py-24" /></div>}>
            {children ?? <ToolComponent />}
          </Suspense>
        </ErrorBoundary>
      </section>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-semibold">How to use {tool.name}</h2>
          <ol className="mt-3 space-y-2 text-sm text-muted">
            {tool.instructions.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-subtle text-[11px] font-semibold text-fg">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="card p-5">
          <h2 className="font-semibold">Privacy</h2>
          {tool.processing === 'local' ? (
            <p className="mt-3 text-sm leading-relaxed text-muted">
              This tool runs entirely in your browser. Your {['pdf', 'images'].includes(tool.category) ? 'files are' : 'input is'} not
              uploaded to {brand.name} or any other server, and nothing is stored after you leave the page.
            </p>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Your text is sent securely to the {brand.name} server, which forwards it to a third-party AI provider to generate the result.
              {brand.name} does not store your text. Avoid submitting sensitive or confidential information.{' '}
              <Link to="/privacy" className="font-medium text-fg underline underline-offset-2">Read the privacy policy</Link>.
            </p>
          )}
        </section>
      </div>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-semibold">Related tools</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((t) => (
              <li key={t.id}><ToolCard tool={t} /></li>
            ))}
          </ul>
        </section>
      )}
    </Container>
  );
}
