import { Link } from 'react-router-dom';
import { Logo } from '../ui/Logo';
import { categories } from '../../data/categories';
import { brand } from '../../config/brand';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
            {brand.tagline} {brand.summary}
          </p>
        </div>
        <nav aria-label="Footer">
          <h2 className="text-sm font-semibold">{brand.name}</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link className="hover:text-fg" to="/">Home</Link></li>
            <li><Link className="hover:text-fg" to="/tools">All Tools</Link></li>
            <li><Link className="hover:text-fg" to="/about">About</Link></li>
            <li><Link className="hover:text-fg" to="/privacy">Privacy Policy</Link></li>
          </ul>
        </nav>
        <nav aria-label="Categories">
          <h2 className="text-sm font-semibold">Categories</h2>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-sm text-muted md:grid-cols-1">
            {categories.map((c) => (
              <li key={c.id}><Link className="hover:text-fg" to={`/tools/${c.id}`}>{c.name}</Link></li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-faint sm:flex-row sm:justify-between sm:px-6">
          <p>© {year} {brand.name}. All rights reserved.</p>
          <p>Most tools run entirely in your browser.</p>
        </div>
      </div>
    </footer>
  );
}
