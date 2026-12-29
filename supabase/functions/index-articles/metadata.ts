/** Decode text once; metadata is data, never HTML to render. */
export function cleanText(value: string): string {
  return value.replace(/<[^>]*>/g, ' ').replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp|rsquo|lsquo|rdquo|ldquo|ndash|mdash);/gi, (entity, code: string) => {
    if (code.startsWith('#')) {
      const number = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : entity;
    }
    const named: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—' };
    return named[code.toLowerCase()] || entity;
  }).replace(/\s+/g, ' ').trim();
}

function attributes(tag: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    result[match[1].toLowerCase()] = match[2] ?? match[3];
  }
  return result;
}

export function isGenericTitle(title: string): boolean {
  return !title || /^(?:global digital marketing\s*(?:&|and)\s*retail)(?:\s+by\s+alex(?:\s+baar)?)?(?:\s*(?:[-–—:|#]|edition|ed\.?)*\s*\d*)?$/i.test(title);
}

export function extractMetadata(html: string) {
  const meta: Record<string, string> = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const attrs = attributes(tag);
    const key = attrs.name || attrs.property;
    if (key && attrs.content) meta[key.toLowerCase()] = cleanText(attrs.content);
  }
  const heading = (tag: string, className: string) => {
    for (const match of html.matchAll(new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)<\\/${tag}>`, 'gi'))) {
      if ((attributes(match[1]).class || '').split(/\s+/).includes(className)) return cleanText(match[2]);
    }
    return '';
  };
  const documentTitle = cleanText(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/\s+[|–—-]\s+(?:by\s+)?Alex Baar.*$/i, '');
  const postTitle = heading('h1', 'post-title') || meta['og:title'] || documentTitle;
  return {
    postTitle,
    authoredTitle: !isGenericTitle(postTitle),
    subtitle: heading('h3', 'subtitle') || null,
    meta_title: documentTitle || meta['og:title'] || null,
    meta_description: meta.description || meta['og:description'] || null,
  };
}

export function chooseTitle(postTitle: string, topics: string[], previousTitle = ''): string {
  if (!isGenericTitle(postTitle)) return postTitle;
  return topics.slice(0, 2).join(' · ') || previousTitle || postTitle || 'Untitled';
}