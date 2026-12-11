import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CornerDownLeft, Search, SearchX } from 'lucide-react';
import { useSearchDialog } from '../../store/search';
import { usePreferences } from '../../store/preferences';
import { searchTools } from '../../lib/search';
import { popularTools, toolById, toolPath } from '../../data/tools';
import { categoryById } from '../../data/categories';
import { cn } from '../../lib/cn';
import type { Tool } from '../../types';

/** Global command-palette style search. Opened with Cmd/Ctrl+K or the search buttons. */
export function SearchDialog() {
  const { open, initialQuery, openSearch, closeSearch } = useSearchDialog();

  // Global shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (useSearchDialog.getState().open) closeSearch();
        else openSearch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openSearch, closeSearch]);

  // Mounting fresh on every open keeps state (query, selection) from leaking between sessions.
  return open ? <SearchPanel initialQuery={initialQuery} onClose={closeSearch} /> : null;
}

function SearchPanel({ initialQuery, onClose }: { initialQuery: string; onClose: () => void }) {
  const closeSearch = onClose;
  const recentIds = usePreferences((s) => s.recent);
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialQuery);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const restore = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    const el = inputRef.current;
    if (el) {
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
    return () => {
      document.body.style.overflow = '';
      if (restore && document.contains(restore)) restore.focus?.();
    };
  }, []);

  const { results, heading } = useMemo(() => {
    if (query.trim()) return { results: searchTools(query), heading: 'Results' };
    const recent = recentIds.map((id) => toolById[id]).filter(Boolean).slice(0, 5);
    return recent.length ? { results: recent, heading: 'Recently used' } : { results: popularTools.slice(0, 6), heading: 'Popular tools' };
  }, [query, recentIds]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const go = (tool: Tool) => {
    closeSearch();
    navigate(toolPath(tool));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => (results.length ? (a + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (results.length ? (a - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[active]) go(results[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeSearch();
    } else if (e.key === 'Tab') {
      e.preventDefault(); // keep focus trapped in the dialog
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-3 pt-[8vh] sm:p-6 sm:pt-[12vh]" onKeyDown={onKeyDown}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={closeSearch} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search tools"
        className="relative flex max-h-[75vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-5 shrink-0 text-faint" aria-hidden />
          <input
            ref={inputRef}
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools… e.g. “merge pdf” or “json”"
            className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-faint"
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={results[active] ? `search-opt-${results[active].id}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="hidden rounded-md border border-line px-1.5 py-0.5 text-[11px] text-faint sm:block">Esc</kbd>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <SearchX className="mb-3 size-8 text-faint" aria-hidden />
              <p className="font-medium">No tools match “{query}”</p>
              <p className="mt-1 text-sm text-muted">Try a shorter word like “pdf”, “image”, “case” or “password”.</p>
            </div>
          ) : (
            <>
              <p className="px-2.5 pt-1.5 pb-2 text-xs font-medium text-faint">{heading}</p>
              <ul id="search-results" role="listbox" ref={listRef} aria-label={heading}>
                {results.map((tool, i) => {
                  const Icon = tool.icon;
                  return (
                    <li
                      key={tool.id}
                      id={`search-opt-${tool.id}`}
                      role="option"
                      aria-selected={i === active}
                      data-index={i}
                      onMouseMove={() => setActive(i)}
                      onClick={() => go(tool)}
                      className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2.5',
                        i === active && 'bg-subtle',
                      )}
                    >
                      <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-surface">
                        <Icon className="size-4" aria-hidden />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{tool.name}</div>
                        <div className="truncate text-xs text-muted">{tool.description}</div>
                      </div>
                      <span className="hidden text-xs text-faint sm:block">{categoryById[tool.category].name}</span>
                      {i === active && <CornerDownLeft className="size-4 shrink-0 text-faint" aria-hidden />}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
        <div className="hidden items-center gap-4 border-t border-line px-4 py-2.5 text-xs text-faint sm:flex">
          <span><kbd className="font-sans">↑ ↓</kbd> to navigate</span>
          <span><kbd className="font-sans">Enter</kbd> to open</span>
          <span><kbd className="font-sans">Esc</kbd> to close</span>
        </div>
      </div>
    </div>
  );
}

export function ShortcutHint({ className }: { className?: string }) {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  return (
    <kbd className={cn('rounded-md border border-line bg-surface px-1.5 py-0.5 font-sans text-[11px] font-medium text-faint', className)}>
      {isMac ? '⌘' : 'Ctrl'} K
    </kbd>
  );
}
