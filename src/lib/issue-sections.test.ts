import { describe, expect, it } from 'vitest';
import { buildSections, decodeText, sitemapSlugs, splitLongText, stripClosingBlock } from '../../supabase/functions/_shared/issue-sections';
import { hasMeaningMatch, isGoodMatch, suggestTopics } from '../../supabase/functions/_shared/search-text';

const words = (n: number, word = 'word') => Array.from({ length: n }, () => word).join(' ');

describe('issue sections', () => {
  it('takes only /p/ addresses from the sitemap and skips the hello post', () => {
    const xml = '<urlset><url><loc>https://x.com/p/issue-ed2</loc></url><url><loc>https://x.com/about</loc></url>' +
      '<url><loc>https://x.com/p/helloooo-global-marketing-and-e-commerce</loc></url><url><loc>https://x.com/p/odd-slug-052</loc></url></urlset>';
    expect(sitemapSlugs(xml)).toEqual(['issue-ed2', 'odd-slug-052']);
  });

  it('splits an issue by heading, with text before the first heading as the introduction', () => {
    const sections = buildSections('<p>Hello from Bangkok</p><h4>Coffee &amp; views</h4><p>Arabica on the 55th floor.</p><h4>Payments</h4><p>UPI for tourists.</p>');
    expect(sections).toEqual([
      { heading: 'Introduction', content: 'Hello from Bangkok' },
      { heading: 'Coffee & views', content: 'Arabica on the 55th floor.' },
      { heading: 'Payments', content: 'UPI for tourists.' },
    ]);
  });

  it('removes closing text only as the closing block at the end of an issue', () => {
    const html = '<h4>Topic</h4><p>I keep an archive of old ads. Thanks for reading this far.</p><p>Thanks for reading my notes on this topic, more follows.</p><p>Real last paragraph.</p>' +
      '<p>Interested in more? Checkout my archive!</p><p><a>Archive</a></p><p>Use my vibe coded search engine to find content.</p><p><a>My vibe coded search engine</a></p>' +
      '<p>Do you want to support me? Consider taking an American Express Card via this referer URL.</p><p>Thanks for reading Crossborder Alex! Subscribe for free.</p>';
    const [section] = buildSections(html);
    expect(section.content).toBe('I keep an archive of old ads. Thanks for reading this far.\nThanks for reading my notes on this topic, more follows.\nReal last paragraph.');
  });

  it('never removes single words such as "archive" from normal sentences', () => {
    const blocks = stripClosingBlock([{ type: 'text', text: 'The archive shows how American Express entered the market.' }]);
    expect(blocks).toHaveLength(1);
  });

  it('splits sections longer than 400 words into parts with the same heading', () => {
    const html = `<h4>Long topic</h4><p>${words(250)}</p><p>${words(250)}</p><p>${words(900)}</p>`;
    const sections = buildSections(html);
    expect(sections.length).toBeGreaterThan(3);
    for (const section of sections) {
      expect(section.heading).toBe('Long topic');
      expect(section.content.split(/\s+/).length).toBeLessThanOrEqual(400);
    }
    expect(sections.map(s => s.content.split(/\s+/).length).reduce((a, b) => a + b, 0)).toBe(1400);
  });

  it('keeps a section of exactly 400 words in one part', () => {
    expect(splitLongText([words(200), words(200)])).toHaveLength(1);
  });

  it('decodes entities in titles, including double-encoded ones', () => {
    expect(decodeText('Retail &gt; online &amp;gt; offline')).toBe('Retail > online > offline');
  });
});

describe('weak results', () => {
  it('treats scores below 0.6 as no match', () => {
    expect(isGoodMatch(0.6)).toBe(true);
    expect(isGoodMatch(0.59)).toBe(false);
    expect(isGoodMatch(NaN)).toBe(false);
  });

  it('treats a closest section below 0.62 similarity as not about the search', () => {
    expect(hasMeaningMatch(0.547)).toBe(false);
    expect(hasMeaningMatch(0.7)).toBe(true);
  });

  it('suggests exactly three topics, closest to the search words first', () => {
    const topics = ['international expansion', 'AI in retail', 'Japan', 'logistics China'];
    expect(suggestTopics('purple elephant tax law', topics)).toEqual(['international expansion', 'AI in retail', 'Japan']);
    expect(suggestTopics('shipping to China', topics)).toEqual(['logistics China', 'international expansion', 'AI in retail']);
  });
});
