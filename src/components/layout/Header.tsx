import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Search, X } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { ThemeToggle } from '../navigation/ThemeToggle';
import { ShortcutHint } from '../navigation/SearchDialog';
import { useSearchDialog } from '../../store/search';
import { cn } from '../../lib/cn';
import { brand } from '../../config/brand';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/tools', label: 'All Tools', end: false },
  { to: '/about', label: 'About', end: true },
];

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const openSearch = useSearchDialog((s) => s.openSearch);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" className="shrink-0 rounded-lg" aria-label={`${brand.name} home`}>
          <Logo />
        </Link>
        <nav aria-label="Main" className="ml-4 hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                cn('rounded-lg px-3 py-2 text-sm font-medium transition-colors', isActive ? 'text-fg' : 'text-muted hover:text-fg')
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openSearch()}
            className="hidden h-9 w-56 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm text-faint transition-colors hover:border-line-strong md:flex"
          >
            <Search className="size-4" aria-hidden />
            <span className="flex-1 text-left">Search tools</span>
            <ShortcutHint />
          </button>
          <button
            type="button"
            onClick={() => openSearch()}
            className="grid size-9 place-items-center rounded-lg text-muted hover:bg-subtle hover:text-fg md:hidden"
            aria-label="Search tools"
          >
            <Search className="size-[18px]" aria-hidden />
          </button>
          <ThemeToggle />
          <button
            type="button"
            className="grid size-9 place-items-center rounded-lg text-muted hover:bg-subtle hover:text-fg md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-line bg-bg px-4 py-3 md:hidden">
          <ul className="space-y-1">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    cn('block rounded-lg px-3 py-2.5 text-[15px] font-medium', isActive ? 'bg-subtle text-fg' : 'text-muted')
                  }
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
