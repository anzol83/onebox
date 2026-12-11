import { Star } from 'lucide-react';
import { usePreferences } from '../../store/preferences';
import { cn } from '../../lib/cn';

export function FavoriteButton({ toolId, toolName, withLabel, className }: { toolId: string; toolName: string; withLabel?: boolean; className?: string }) {
  const fav = usePreferences((s) => s.favorites.includes(toolId));
  const toggle = usePreferences((s) => s.toggleFavorite);
  // With a visible label, the accessible name must include that text (WCAG 2.5.3).
  const label = withLabel ? `${fav ? 'Favorited' : 'Favorite'}: ${toolName}` : fav ? `Remove ${toolName} from favorites` : `Add ${toolName} to favorites`;
  return (
    <button
      type="button"
      aria-pressed={fav}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(toolId);
      }}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg text-sm font-medium transition-colors',
        withLabel ? 'border border-line bg-surface px-3 py-1.5 hover:border-line-strong' : 'size-8 justify-center hover:bg-subtle',
        fav ? 'text-amber-500' : 'text-faint hover:text-fg',
        className,
      )}
    >
      <Star className={cn('size-4', fav && 'fill-current')} aria-hidden />
      {withLabel && <span className={cn(fav ? 'text-fg' : 'text-muted')}>{fav ? 'Favorited' : 'Favorite'}</span>}
    </button>
  );
}
