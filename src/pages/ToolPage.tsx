import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { findTool } from '../data/tools';
import { ToolLayout } from '../components/tools/ToolLayout';
import { usePreferences } from '../store/preferences';
import { useSeo } from '../lib/seo';
import type { Tool } from '../types';
import NotFound from './NotFound';
import { toolMeta } from '../config/pages';

export default function ToolPage() {
  const { category, slug } = useParams();
  const tool = findTool(category, slug);
  if (!tool) return <NotFound />;
  // key resets all tool state when navigating between tools
  return <ToolView key={tool.id} tool={tool} />;
}

function ToolView({ tool }: { tool: Tool }) {
  const recordVisit = usePreferences((s) => s.recordVisit);
  useEffect(() => {
    recordVisit(tool.id);
  }, [tool.id, recordVisit]);
  useSeo(toolMeta(tool));
  return <ToolLayout tool={tool} />;
}
