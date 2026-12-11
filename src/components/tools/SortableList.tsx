import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, GripVertical, X } from 'lucide-react';
import { cn } from '../../lib/cn';

interface Props<T extends { id: string }> {
  items: T[];
  onChange: (items: T[]) => void;
  render: (item: T, index: number) => ReactNode;
  itemLabel: (item: T) => string;
}

/** Reorderable list: drag on desktop, arrow buttons everywhere (keyboard and touch friendly). */
export function SortableList<T extends { id: string }>({ items, onChange, render, itemLabel }: Props<T>) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = items.slice();
    const [m] = next.splice(from, 1);
    next.splice(to, 0, m);
    onChange(next);
  };

  return (
    <ol className="space-y-2" data-testid="sortable-list">
      {items.map((item, i) => (
        <li
          key={item.id}
          draggable
          onDragStart={(e) => {
            setDragId(item.id);
            e.dataTransfer.effectAllowed = 'move';
          }}
          onDragOver={(e) => {
            if (!dragId) return;
            e.preventDefault();
            setOverId(item.id);
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (dragId) move(items.findIndex((x) => x.id === dragId), i);
            setDragId(null);
            setOverId(null);
          }}
          onDragEnd={() => {
            setDragId(null);
            setOverId(null);
          }}
          className={cn(
            'flex items-center gap-2 rounded-xl border bg-surface p-2 pr-1.5 transition-colors sm:gap-3',
            overId === item.id && dragId !== item.id ? 'border-accent-500' : 'border-line',
            dragId === item.id && 'opacity-50',
          )}
        >
          <GripVertical className="hidden size-4 shrink-0 cursor-grab text-faint sm:block" aria-hidden />
          <span className="w-5 shrink-0 text-center text-xs font-medium text-faint tabular-nums">{i + 1}</span>
          <div className="min-w-0 flex-1">{render(item, i)}</div>
          <div className="flex shrink-0 items-center">
            <IconBtn label={`Move ${itemLabel(item)} up`} disabled={i === 0} onClick={() => move(i, i - 1)}>
              <ArrowUp className="size-4" />
            </IconBtn>
            <IconBtn label={`Move ${itemLabel(item)} down`} disabled={i === items.length - 1} onClick={() => move(i, i + 1)}>
              <ArrowDown className="size-4" />
            </IconBtn>
            <IconBtn label={`Remove ${itemLabel(item)}`} onClick={() => onChange(items.filter((x) => x.id !== item.id))} danger>
              <X className="size-4" />
            </IconBtn>
          </div>
        </li>
      ))}
    </ol>
  );
}

function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent',
        danger && 'hover:text-red-600',
      )}
    >
      {children}
    </button>
  );
}
