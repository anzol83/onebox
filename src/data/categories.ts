import { PenLine, FileText, Image, Type, Code2, Sparkles } from 'lucide-react';
import type { Category, CategoryId } from '../types';

export const categories: Category[] = [
  { id: 'writing', name: 'Writing', title: 'Writing tools', description: 'Paraphrase, check grammar, summarize and count words.', icon: PenLine },
  { id: 'pdf', name: 'PDF', title: 'PDF tools', description: 'Merge, split, compress and create PDF files.', icon: FileText },
  { id: 'images', name: 'Images', title: 'Image tools', description: 'Compress, resize, convert and crop images.', icon: Image },
  { id: 'text', name: 'Text', title: 'Text tools', description: 'Change case, clean up text and compare versions.', icon: Type },
  { id: 'developer', name: 'Developer', title: 'Developer tools', description: 'Format JSON, encode data and generate UUIDs.', icon: Code2 },
  { id: 'everyday', name: 'Everyday', title: 'Everyday tools', description: 'QR codes, passwords, percentages and ages.', icon: Sparkles },
];

export const categoryById = Object.fromEntries(categories.map((c) => [c.id, c])) as Record<CategoryId, Category>;
