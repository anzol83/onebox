import { Link } from 'react-router-dom';
import { Compass, Search } from 'lucide-react';
import { Container } from '../components/layout/Layout';
import { Button } from '../components/ui/Button';
import { useSearchDialog } from '../store/search';
import { useSeo } from '../lib/seo';
import { staticPages } from '../config/pages';

export default function NotFound() {
  useSeo(staticPages.notFound(), { noindex: true });
  const openSearch = useSearchDialog((s) => s.openSearch);
  return (
    <Container className="py-24 text-center sm:py-32">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-subtle text-faint">
        <Compass className="size-7" aria-hidden />
      </div>
      <p className="mt-6 text-sm font-semibold text-accent-600 dark:text-accent-400">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">This page isn’t in the box</h1>
      <p className="mx-auto mt-3 max-w-md text-muted">The link may be broken or the page may have moved. Try searching for the tool you need.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button variant="primary" onClick={() => openSearch()}><Search className="size-4" aria-hidden /> Search tools</Button>
        <Link to="/" className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-4 text-sm font-medium hover:border-line-strong">Go home</Link>
      </div>
    </Container>
  );
}
