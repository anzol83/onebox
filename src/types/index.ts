import type { LucideIcon } from 'lucide-react';
import type { ComponentType, LazyExoticComponent } from 'react';

export type CategoryId = 'writing' | 'pdf' | 'images' | 'text' | 'developer' | 'everyday';

/** Where a tool does its work. Shown to users on every tool page. */
export type ProcessingType = 'local' | 'remote';

export interface Category {
  id: CategoryId;
  name: string;
  /** Heading used on the category page, e.g. “Image tools”. */
  title: string;
  description: string;
  icon: LucideIcon;
}

export interface Tool {
  id: string;
  name: string;
  slug: string;
  description: string;
  /** Longer copy used for meta description and page intro. */
  summary: string;
  category: CategoryId;
  icon: LucideIcon;
  keywords: string[];
  processing: ProcessingType;
  related: string[];
  popular?: boolean;
  /** Short how-to steps shown on the tool page. */
  instructions: string[];
  component: LazyExoticComponent<ComponentType>;
}
