import { lazy } from 'react';
import {
  Repeat2, SpellCheck, AlignLeft, MessageSquareQuote, Hash,
  Combine, Scissors, FileArchive, FileImage,
  ImageDown, Scaling, RefreshCw, Crop,
  CaseSensitive, Eraser, GitCompare,
  Braces, Binary, Fingerprint, Link2,
  QrCode, KeyRound, Percent, CalendarDays,
} from 'lucide-react';
import type { CategoryId, Tool } from '../types';

/**
 * Central tool registry — the single source of truth for tool metadata.
 * Navigation, search, category pages, popular tools, related tools, SEO and the
 * sitemap are all generated from this list.
 */
export const tools: Tool[] = [
  /* ------------------------------- Writing ------------------------------- */
  {
    id: 'paraphraser', slug: 'paraphraser', category: 'writing', name: 'AI Paraphraser', icon: Repeat2,
    description: 'Rewrite text in a different style while keeping its meaning.',
    summary: 'Free AI paraphrasing tool. Rewrite sentences and paragraphs in standard, professional, simple, academic, casual or natural human-sounding style.',
    keywords: ['rephrase', 'reword', 'rewrite', 'paraphrasing', 'spin', 'ai writer', 'humanize', 'humanizer', 'natural writing'],
    processing: 'remote', related: ['tone-changer', 'grammar-checker', 'summarizer'], popular: true,
    instructions: ['Paste or type your text.', 'Choose a writing style.', 'Click Paraphrase and copy the result.'],
    component: lazy(() => import('../tools/writing/Paraphraser')),
  },
  {
    id: 'grammar-checker', slug: 'grammar-checker', category: 'writing', name: 'Grammar Checker', icon: SpellCheck,
    description: 'Find and fix grammar, spelling and punctuation mistakes.',
    summary: 'Check grammar, spelling and punctuation online. See each suggested correction and copy the corrected text.',
    keywords: ['spell check', 'spelling', 'proofread', 'punctuation', 'typos', 'correct'],
    processing: 'remote', related: ['paraphraser', 'word-counter', 'tone-changer'], popular: true,
    instructions: ['Paste the text you want to check.', 'Click Check grammar.', 'Review each correction and copy the corrected text.'],
    component: lazy(() => import('../tools/writing/GrammarChecker')),
  },
  {
    id: 'summarizer', slug: 'summarizer', category: 'writing', name: 'Text Summarizer', icon: AlignLeft,
    description: 'Turn long text into a short, medium or detailed summary.',
    summary: 'Summarize articles, notes and documents into short, medium or detailed summaries.',
    keywords: ['summary', 'tldr', 'shorten', 'condense', 'key points', 'abstract'],
    processing: 'remote', related: ['paraphraser', 'word-counter', 'tone-changer'],
    instructions: ['Paste the text to summarize.', 'Pick a summary length.', 'Click Summarize and copy the summary.'],
    component: lazy(() => import('../tools/writing/Summarizer')),
  },
  {
    id: 'tone-changer', slug: 'tone-changer', category: 'writing', name: 'Tone Changer', icon: MessageSquareQuote,
    description: 'Rewrite text to sound professional, friendly, formal and more.',
    summary: 'Change the tone of your writing to professional, friendly, formal, casual or confident.',
    keywords: ['tone', 'formal', 'friendly', 'email tone', 'rewrite', 'polite'],
    processing: 'remote', related: ['paraphraser', 'grammar-checker', 'summarizer'],
    instructions: ['Paste your text.', 'Choose the tone you want.', 'Click Rewrite and copy the result.'],
    component: lazy(() => import('../tools/writing/ToneChanger')),
  },
  {
    id: 'word-counter', slug: 'word-counter', category: 'writing', name: 'Word Counter', icon: Hash,
    description: 'Count words, characters, sentences, paragraphs and reading time.',
    summary: 'Live word and character counter with sentence, paragraph and reading time statistics. Works entirely in your browser.',
    keywords: ['character count', 'letter count', 'reading time', 'essay length', 'count words'],
    processing: 'local', related: ['case-converter', 'text-cleaner', 'summarizer'], popular: true,
    instructions: ['Type or paste text.', 'Statistics update as you type.'],
    component: lazy(() => import('../tools/writing/WordCounter')),
  },

  /* --------------------------------- PDF --------------------------------- */
  {
    id: 'merge-pdf', slug: 'merge-pdf', category: 'pdf', name: 'Merge PDF', icon: Combine,
    description: 'Combine multiple PDF files into one document.',
    summary: 'Merge PDF files online in your browser. Reorder files and download a single combined PDF. Files never leave your device.',
    keywords: ['combine pdf', 'join pdf', 'append pdf', 'pdf merger'],
    processing: 'local', related: ['split-pdf', 'compress-pdf', 'images-to-pdf'], popular: true,
    instructions: ['Add two or more PDF files.', 'Drag or use the arrows to reorder.', 'Click Merge PDF and download.'],
    component: lazy(() => import('../tools/pdf/MergePdf')),
  },
  {
    id: 'split-pdf', slug: 'split-pdf', category: 'pdf', name: 'Split PDF', icon: Scissors,
    description: 'Extract page ranges into separate PDF files.',
    summary: 'Split a PDF into separate documents by page range, or extract every page. Runs locally in your browser.',
    keywords: ['extract pages', 'separate pdf', 'pdf pages', 'cut pdf', 'page range'],
    processing: 'local', related: ['merge-pdf', 'compress-pdf'],
    instructions: ['Upload a PDF.', 'Enter page ranges such as 1-3, 5, 8-10.', 'Click Split and download each file or a ZIP.'],
    component: lazy(() => import('../tools/pdf/SplitPdf')),
  },
  {
    id: 'compress-pdf', slug: 'compress-pdf', category: 'pdf', name: 'Compress PDF', icon: FileArchive,
    description: 'Reduce PDF file size, with honest before-and-after results.',
    summary: 'Compress PDF files in your browser. Choose lossless optimization or stronger image-based compression and see the real size change.',
    keywords: ['reduce pdf size', 'shrink pdf', 'smaller pdf', 'optimize pdf'],
    processing: 'local', related: ['merge-pdf', 'split-pdf', 'image-compressor'], popular: true,
    instructions: ['Upload a PDF.', 'Choose a compression method.', 'Compare sizes and download if the result is smaller.'],
    component: lazy(() => import('../tools/pdf/CompressPdf')),
  },
  {
    id: 'images-to-pdf', slug: 'images-to-pdf', category: 'pdf', name: 'Images to PDF', icon: FileImage,
    description: 'Convert JPG, PNG and WebP images into a PDF.',
    summary: 'Convert images to a PDF document. Reorder pages, choose page size and download — all in your browser.',
    keywords: ['jpg to pdf', 'png to pdf', 'photo to pdf', 'image to pdf', 'scan to pdf'],
    processing: 'local', related: ['merge-pdf', 'image-compressor', 'image-converter'],
    instructions: ['Add your images.', 'Reorder them as pages.', 'Click Create PDF and download.'],
    component: lazy(() => import('../tools/pdf/ImagesToPdf')),
  },

  /* -------------------------------- Images ------------------------------- */
  {
    id: 'image-compressor', slug: 'image-compressor', category: 'images', name: 'Image Compressor', icon: ImageDown,
    description: 'Shrink JPG, PNG and WebP images with a quality slider.',
    summary: 'Compress JPG, PNG and WebP images in your browser. Adjust quality, compare sizes and download.',
    keywords: ['reduce image size', 'optimize image', 'shrink photo', 'compress jpg', 'compress png'],
    processing: 'local', related: ['image-resizer', 'image-converter', 'compress-pdf'], popular: true,
    instructions: ['Upload an image.', 'Adjust the quality.', 'Compare the result and download.'],
    component: lazy(() => import('../tools/images/ImageCompressor')),
  },
  {
    id: 'image-resizer', slug: 'image-resizer', category: 'images', name: 'Image Resizer', icon: Scaling,
    description: 'Change image dimensions with optional aspect ratio lock.',
    summary: 'Resize images to exact pixel dimensions or by percentage, with aspect ratio lock. Processed locally.',
    keywords: ['resize photo', 'change dimensions', 'scale image', 'make image smaller', 'pixels'],
    processing: 'local', related: ['image-cropper', 'image-compressor', 'image-converter'],
    instructions: ['Upload an image.', 'Enter a new width or height.', 'Click Resize and download.'],
    component: lazy(() => import('../tools/images/ImageResizer')),
  },
  {
    id: 'image-converter', slug: 'image-converter', category: 'images', name: 'Image Converter', icon: RefreshCw,
    description: 'Convert images between PNG, JPEG and WebP.',
    summary: 'Convert images between PNG, JPEG and WebP formats in your browser with quality control.',
    keywords: ['png to jpg', 'jpg to png', 'webp to png', 'convert webp', 'change format'],
    processing: 'local', related: ['image-compressor', 'image-resizer', 'images-to-pdf'],
    instructions: ['Upload an image.', 'Choose the output format.', 'Click Convert and download.'],
    component: lazy(() => import('../tools/images/ImageConverter')),
  },
  {
    id: 'image-cropper', slug: 'image-cropper', category: 'images', name: 'Image Cropper', icon: Crop,
    description: 'Crop images with free or fixed aspect ratios.',
    summary: 'Crop images interactively with free, 1:1, 4:3 or 16:9 aspect ratios. Runs entirely in your browser.',
    keywords: ['crop photo', 'trim image', 'square image', 'cut image', 'aspect ratio'],
    processing: 'local', related: ['image-resizer', 'image-compressor'],
    instructions: ['Upload an image.', 'Drag the selection or its corners.', 'Click Crop and download.'],
    component: lazy(() => import('../tools/images/ImageCropper')),
  },

  /* --------------------------------- Text -------------------------------- */
  {
    id: 'case-converter', slug: 'case-converter', category: 'text', name: 'Case Converter', icon: CaseSensitive,
    description: 'Convert text to upper, lower, title, sentence or alternating case.',
    summary: 'Change text case online: UPPERCASE, lowercase, Title Case, Sentence case and aLtErNaTiNg case.',
    keywords: ['uppercase', 'lowercase', 'title case', 'capitalize', 'sentence case'],
    processing: 'local', related: ['text-cleaner', 'word-counter'], popular: true,
    instructions: ['Paste your text.', 'Choose a case.', 'Copy the converted text.'],
    component: lazy(() => import('../tools/text/CaseConverter')),
  },
  {
    id: 'text-cleaner', slug: 'text-cleaner', category: 'text', name: 'Text Cleaner', icon: Eraser,
    description: 'Remove extra spaces, empty lines and duplicate lines.',
    summary: 'Clean up messy text: remove extra spaces, duplicate lines and empty lines, and trim whitespace.',
    keywords: ['remove spaces', 'remove duplicates', 'remove blank lines', 'trim', 'whitespace'],
    processing: 'local', related: ['case-converter', 'text-diff', 'word-counter'],
    instructions: ['Paste your text.', 'Select the cleaning operations.', 'Copy the cleaned text.'],
    component: lazy(() => import('../tools/text/TextCleaner')),
  },
  {
    id: 'text-diff', slug: 'text-diff', category: 'text', name: 'Text Diff Checker', icon: GitCompare,
    description: 'Compare two texts and highlight what changed.',
    summary: 'Compare two blocks of text and see additions and removals highlighted by line, word or character.',
    keywords: ['compare text', 'difference', 'diff', 'changes', 'compare documents'],
    processing: 'local', related: ['text-cleaner', 'json-formatter'],
    instructions: ['Paste the original text on the left.', 'Paste the changed text on the right.', 'Click Compare.'],
    component: lazy(() => import('../tools/text/TextDiff')),
  },

  /* ------------------------------ Developer ------------------------------ */
  {
    id: 'json-formatter', slug: 'json-formatter', category: 'developer', name: 'JSON Formatter', icon: Braces,
    description: 'Format, minify and validate JSON with clear errors.',
    summary: 'Beautify, minify and validate JSON online with line and column error messages.',
    keywords: ['json beautifier', 'json validator', 'pretty print', 'minify json', 'json lint'],
    processing: 'local', related: ['base64', 'url-encoder', 'text-diff'], popular: true,
    instructions: ['Paste JSON.', 'Click Format, Minify or Validate.', 'Copy the output.'],
    component: lazy(() => import('../tools/developer/JsonFormatter')),
  },
  {
    id: 'base64', slug: 'base64', category: 'developer', name: 'Base64 Encoder/Decoder', icon: Binary,
    description: 'Encode text to Base64 or decode it, with full Unicode support.',
    summary: 'Encode and decode Base64 online with proper UTF-8 (Unicode and emoji) support and input validation.',
    keywords: ['base64 encode', 'base64 decode', 'b64', 'encoding'],
    processing: 'local', related: ['url-encoder', 'json-formatter', 'uuid-generator'],
    instructions: ['Choose Encode or Decode.', 'Paste your input.', 'Copy the output.'],
    component: lazy(() => import('../tools/developer/Base64')),
  },
  {
    id: 'uuid-generator', slug: 'uuid-generator', category: 'developer', name: 'UUID Generator', icon: Fingerprint,
    description: 'Generate one or many random UUID v4 values.',
    summary: 'Generate cryptographically random UUID v4 identifiers in bulk and copy them individually or all at once.',
    keywords: ['guid', 'uuid v4', 'unique id', 'random id', 'identifier'],
    processing: 'local', related: ['password-generator', 'base64'],
    instructions: ['Choose how many UUIDs you need.', 'Click Generate.', 'Copy one or all.'],
    component: lazy(() => import('../tools/developer/UuidGenerator')),
  },
  {
    id: 'url-encoder', slug: 'url-encoder', category: 'developer', name: 'URL Encoder/Decoder', icon: Link2,
    description: 'Percent-encode or decode URL components safely.',
    summary: 'Encode and decode URL components (percent-encoding) with clear errors for malformed input.',
    keywords: ['urlencode', 'urldecode', 'percent encoding', 'query string', 'escape url'],
    processing: 'local', related: ['base64', 'json-formatter'],
    instructions: ['Choose Encode or Decode.', 'Paste your input.', 'Copy the output.'],
    component: lazy(() => import('../tools/developer/UrlEncoder')),
  },

  /* ------------------------------- Everyday ------------------------------ */
  {
    id: 'qr-generator', slug: 'qr-generator', category: 'everyday', name: 'QR Code Generator', icon: QrCode,
    description: 'Create QR codes for links and text, with custom colours.',
    summary: 'Generate QR codes for URLs and text with custom colours. Download as PNG. Created in your browser.',
    keywords: ['qr', 'qr code maker', 'barcode', 'link to qr', 'scan code'],
    processing: 'local', related: ['password-generator', 'url-encoder'], popular: true,
    instructions: ['Enter a URL or text.', 'Pick colours and size.', 'Download or copy the PNG.'],
    component: lazy(() => import('../tools/everyday/QrGenerator')),
  },
  {
    id: 'password-generator', slug: 'password-generator', category: 'everyday', name: 'Password Generator', icon: KeyRound,
    description: 'Generate strong random passwords. Nothing is stored.',
    summary: 'Generate strong, random passwords with crypto.getRandomValues. Choose length and character sets. Passwords are never stored.',
    keywords: ['strong password', 'random password', 'secure password', 'passphrase'],
    processing: 'local', related: ['uuid-generator', 'qr-generator'], popular: true,
    instructions: ['Choose a length and character types.', 'Click Generate.', 'Copy your password.'],
    component: lazy(() => import('../tools/everyday/PasswordGenerator')),
  },
  {
    id: 'percentage-calculator', slug: 'percentage-calculator', category: 'everyday', name: 'Percentage Calculator', icon: Percent,
    description: 'Work out percentages, ratios and percentage change.',
    summary: 'Calculate X% of Y, what percentage X is of Y, and percentage increase or decrease.',
    keywords: ['percent', 'percentage change', 'increase', 'decrease', 'discount', 'ratio'],
    processing: 'local', related: ['age-calculator'],
    instructions: ['Pick a calculation.', 'Enter your numbers.', 'The result updates instantly.'],
    component: lazy(() => import('../tools/everyday/PercentageCalculator')),
  },
  {
    id: 'age-calculator', slug: 'age-calculator', category: 'everyday', name: 'Age Calculator', icon: CalendarDays,
    description: 'Calculate exact age in years, months and days.',
    summary: 'Calculate your exact age in years, months and days, plus total days lived and days until your next birthday.',
    keywords: ['birthday', 'how old am i', 'date of birth', 'age in days', 'dob'],
    processing: 'local', related: ['percentage-calculator'],
    instructions: ['Enter a date of birth.', 'Optionally change the “age on” date.', 'See the exact age.'],
    component: lazy(() => import('../tools/everyday/AgeCalculator')),
  },
];

export const toolById = Object.fromEntries(tools.map((t) => [t.id, t])) as Record<string, Tool>;

export function toolPath(tool: Pick<Tool, 'category' | 'slug'>): string {
  return `/tools/${tool.category}/${tool.slug}`;
}

export function toolsInCategory(id: CategoryId): Tool[] {
  return tools.filter((t) => t.category === id);
}

export function findTool(category: string | undefined, slug: string | undefined): Tool | undefined {
  return tools.find((t) => t.category === category && t.slug === slug);
}

export const popularTools = tools.filter((t) => t.popular);
