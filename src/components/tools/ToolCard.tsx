import { Link } from 'react-router-dom';
import { Cloud } from 'lucide-react';
import type { Tool } from '../../types';
import { toolPath } from '../../data/tools';
import { FavoriteButton } from './FavoriteButton';

export function ToolCard({ tool }: { tool: Tool }) {
  const Icon = tool.icon;
  return (
    <Link
      to={toolPath(tool)}
      className="group card relative flex h-full flex-col p-4 transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-[0_2px_12px_-4px_rgb(0_0_0/0.08)] sm:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="grid size-10 place-items-center rounded-xl bg-subtle text-fg transition-colors group-hover:bg-accent-50 group-hover:text-accent-600 dark:group-hover:bg-accent-500/15 dark:group-hover:text-accent-200">
          <Icon className="size-5" aria-hidden />
        </div>
        <FavoriteButton toolId={tool.id} toolName={tool.name} className="-mt-1 -mr-1" />
      </div>
      <h3 className="mt-3.5 font-semibold">{tool.name}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted">{tool.description}</p>
      {tool.processing === 'remote' && (
        <span className="mt-3 inline-flex w-fit items-center gap-1 rounded-md bg-subtle px-1.5 py-0.5 text-[11px] font-medium text-muted">
          <Cloud className="size-3" aria-hidden /> Uses cloud AI
        </span>
      )}
    </Link>
  );
}
