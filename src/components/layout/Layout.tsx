import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { Header } from './Header';
import { Footer } from './Footer';
import { SearchDialog } from '../navigation/SearchDialog';
import { LoadingState } from '../ui/Feedback';
import { useApplyTheme } from '../../hooks/useTheme';

export function Layout() {
  useApplyTheme();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <a href="#main" className="sr-only z-50 rounded-lg bg-fg px-3 py-2 text-bg focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Suspense fallback={<LoadingState label="Loading…" className="py-32" />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <SearchDialog />
      {/* Cookieless page-view analytics; only sends data on Vercel production deployments. */}
      <Analytics mode="production" />
    </div>
  );
}

export function Container({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 ${className}`}>{children}</div>;
}