import { describe, expect, it } from 'vitest';
import { chooseTitle, extractMetadata } from '../../supabase/functions/index-articles/metadata';

describe('newsletter metadata', () => {
  it('prefers the edited post headline over topics and SEO title', () => {
    const metadata = extractMetadata(`<title>Quick commerce in India</title><h1 class="post-title published">What Blinkit and Zepto show about quick commerce in India (#165)</h1>`);
    expect(chooseTitle(metadata.postTitle, ['Alex Ad Analysis', 'Blinkit app'])).toBe('What Blinkit and Zepto show about quick commerce in India (#165)');
    expect(metadata.meta_title).toBe('Quick commerce in India');
    expect(metadata.authoredTitle).toBe(true);
  });
  it('keeps topic-based headlines for generic masthead titles', () => {
    expect(chooseTitle('Global Digital Marketing & Retail by Alex 164', ['Stop solving lab problems', 'Unfiltered Amsterdam'])).toBe('Stop solving lab problems · Unfiltered Amsterdam');
    expect(chooseTitle('Global Digital Marketing & Retail by Alex 12', [], 'Existing useful title')).toBe('Existing useful title');
  });
  it('extracts and decodes subtitle and metadata regardless of attribute order', () => {
    const metadata = extractMetadata(`<h3 dir='auto' class='subtitle other'>Also: <em>IKEA</em> &amp; airports</h3><meta content='India&#8217;s six-minute deliveries' name='description'><meta content='Social description' property='og:description'><meta property='og:title' content='Blinkit &amp; Zepto'>`);
    expect(metadata.subtitle).toBe('Also: IKEA & airports');
    expect(metadata.meta_description).toBe('India’s six-minute deliveries');
    expect(metadata.postTitle).toBe('Blinkit & Zepto');
  });
  it('uses social metadata when a page omits standard metadata', () => {
    const metadata = extractMetadata(`<meta property="og:title" content="Vietnam retail"><meta property="og:description" content="New retail opportunities">`);
    expect(metadata.meta_title).toBe('Vietnam retail');
    expect(metadata.meta_description).toBe('New retail opportunities');
  });
});