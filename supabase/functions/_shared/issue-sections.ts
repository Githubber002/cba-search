/** Pure helpers that turn a Substack post body into searchable sections. */

export const SKIPPED_SLUGS = new Set(['helloooo-global-marketing-and-e-commerce']);
export const MAX_SECTION_WORDS = 400;
export const INTRO_HEADING = 'Introduction';

export interface Block { type: 'heading' | 'text'; text: string }
export interface Section { heading: string; content: string }

const NAMED: Record<string, string> = {
  amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“',
  ndash: '–', mdash: '—', hellip: '…', euro: '€', pound: '£', copy: '©', reg: '®', trade: '™',
};

/** Decode HTML entities and collapse whitespace; the result is plain text, never HTML. */
export function decodeText(value: string): string {
  let text = value || '';
  // Two passes cover double-encoded text such as "&amp;gt;".
  for (let pass = 0; pass < 2; pass++) {
    text = text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code: string) => {
      if (code[0] === '#') {
        const number = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : entity;
      }
      return NAMED[code.toLowerCase()] ?? entity;
    });
  }
  return text.replace(/\s+/g, ' ').trim();
}

/** Post slugs from the sitemap: only addresses containing /p/, in sitemap order, without skipped posts. */
export function sitemapSlugs(xml: string): string[] {
  const slugs: string[] = [];
  for (const match of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
    const slug = match[1].match(/\/p\/([^/?#]+)/)?.[1];
    if (slug && !SKIPPED_SLUGS.has(slug) && !slugs.includes(slug)) slugs.push(slug);
  }
  return slugs;
}

/** Headings and paragraph-level text blocks, in reading order. */
export function htmlToBlocks(html: string): Block[] {
  const marked = (html || '')
    .replace(/<(script|style|svg|form|button)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, _n, inner: string) => `\n\u0001${inner.replace(/\n/g, ' ')}\n`)
    .replace(/<\/(p|div|li|blockquote|figcaption|figure|ul|ol|pre|tr)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  const blocks: Block[] = [];
  for (const line of marked.split('\n')) {
    const heading = line.includes('\u0001');
    const text = decodeText(line.replace(/\u0001/g, ''));
    if (text) blocks.push({ type: heading ? 'heading' : 'text', text });
  }
  return blocks;
}

// Each pattern describes a whole closing block; they are only ever tested against trailing blocks.
const CLOSING_BLOCKS: RegExp[] = [
  /^thank(s| you) for reading\b/i,
  /^(newsletter )?archive( newsletters)?$/i,
  /^(interested in more|curious for more)\b/i,
  /^check ?out my archive\b/i,
  /^(or )?use my vibe coded search engine\b/i,
  /^my vibe coded search engine$/i,
  /^do you want to support me\?.*american express/i,
  /^american express\b/i,
  /^(share|subscribe|leave a comment)$/i,
  /^that[’']s it for this\b/i,
  /^see you (again )?in the next edition\b/i,
  /^thank you,?$/i,
  /^alex( baar)?$/i,
];

export function isClosingBlock(text: string): boolean {
  return CLOSING_BLOCKS.some(pattern => pattern.test(text.trim()));
}

/** Drop the repeated closing block at the end of an issue. Text elsewhere is never touched. */
export function stripClosingBlock(blocks: Block[]): Block[] {
  let end = blocks.length;
  while (end > 0 && isClosingBlock(blocks[end - 1].text)) end--;
  return blocks.slice(0, end);
}

const wordCount = (text: string) => (text.match(/\S+/g) || []).length;

function splitOversized(text: string, maxWords: number): string[] {
  const sentences = text.match(/[^.!?]+(?:[.!?]+["”’)]*\s*|$)/g) || [text];
  const pieces: string[] = [];
  for (const sentence of sentences) {
    const words = sentence.trim().split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i += maxWords) pieces.push(words.slice(i, i + maxWords).join(' '));
  }
  return pieces;
}

/** Pack paragraphs into parts of at most maxWords words, breaking at paragraph, then sentence boundaries. */
export function splitLongText(paragraphs: string[], maxWords = MAX_SECTION_WORDS): string[] {
  const units = paragraphs.flatMap(p => wordCount(p) > maxWords ? splitOversized(p, maxWords) : [p]);
  const parts: string[] = [];
  let current: string[] = [];
  let words = 0;
  for (const unit of units) {
    const size = wordCount(unit);
    if (current.length && words + size > maxWords) { parts.push(current.join('\n')); current = []; words = 0; }
    current.push(unit);
    words += size;
  }
  if (current.length) parts.push(current.join('\n'));
  return parts;
}

/** Split an issue body into sections by heading; long sections become several parts with the same heading. */
export function buildSections(html: string, maxWords = MAX_SECTION_WORDS): Section[] {
  const blocks = stripClosingBlock(htmlToBlocks(html));
  const groups: { heading: string; paragraphs: string[] }[] = [{ heading: INTRO_HEADING, paragraphs: [] }];
  for (const block of blocks) {
    if (block.type === 'heading') groups.push({ heading: block.text, paragraphs: [] });
    else groups[groups.length - 1].paragraphs.push(block.text);
  }
  const sections: Section[] = [];
  for (const group of groups) {
    if (!group.paragraphs.length) {
      if (group.heading !== INTRO_HEADING) sections.push({ heading: group.heading, content: '' });
      continue;
    }
    for (const content of splitLongText(group.paragraphs, maxWords)) sections.push({ heading: group.heading, content });
  }
  return sections;
}
