import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { chooseTitle, extractMetadata } from './metadata.ts';

const BASE_URL = 'https://www.crossborderalex.com/p/global-digital-marketing-and-retail-ed';
const TOTAL_EDITIONS = 165;

// Known URL exceptions (edition number -> full URL)
const URL_EXCEPTIONS: Record<number, string> = {
  1: 'https://www.crossborderalex.com/p/global-digital-marketing-retail-ed1',
  2: 'https://www.crossborderalex.com/p/global-digital-marketing-and-retail',
  3: 'https://www.crossborderalex.com/p/global-digital-marketing-and-retail-075',
  5: 'https://www.crossborderalex.com/p/global-digital-marketing-and-retail-722',
  11: 'https://www.crossborderalex.com/p/global-digital-marketing-and-retail-584',
  17: 'https://www.crossborderalex.com/p/global-digital-marketing-and-retail-c3a',
  19: 'https://www.crossborderalex.com/p/global-digital-marketing-and-retail-5b7',
  73: 'https://www.crossborderalex.com/p/global-digital-marketing-and-retail-ed73',
  109: 'https://www.crossborderalex.com/p/global-digital-marketing-and-retail-ed109109',
  152: 'https://www.crossborderalex.com/p/clobal-digital-marketing-and-retail-ed152',
  164: 'https://www.crossborderalex.com/p/global-digital-marketing-and-retail-052',
};

// Editions that use ed-{n} pattern (with hyphen)
const HYPHENATED_EDITIONS = new Set([
  ...Array.from({ length: 21 }, (_, i) => 22 + i), // 22-42
  ...Array.from({ length: 5 }, (_, i) => 44 + i),  // 44-48
]);

interface Article {
  url: string;
  title: string;
  subtitle: string | null;
  meta_title: string | null;
  meta_description: string | null;
  content: string;
  published_date: string | null;
  topics: string[];
  images: string[];
}

// Generate all possible article URLs
function generateAllArticleUrls(): string[] {
  const urls: string[] = [];
  
  for (let i = 1; i <= TOTAL_EDITIONS; i++) {
    if (URL_EXCEPTIONS[i]) {
      urls.push(URL_EXCEPTIONS[i]);
    } else if (HYPHENATED_EDITIONS.has(i)) {
      urls.push(`${BASE_URL}-${i}`); // ed-22, ed-42, etc.
    } else {
      urls.push(`${BASE_URL}${i}`);
    }
  }
  
  console.log(`Generated ${urls.length} article URLs`);
  return urls;
}

// Parse a single article
async function parseArticle(url: string): Promise<Article | null> {
  try {
    console.log(`Fetching: ${url}`);
    const response = await fetch(url);
    
    if (!response.ok) {
      console.log(`Skipping ${url} - status ${response.status}`);
      return null;
    }
    
    const html = await response.text();

    const metadata = extractMetadata(html);
    const subtitle = metadata.subtitle;

    // Extract date: Substack exposes it in structured data; the datetime attribute is a legacy fallback
    const dateMatch = html.match(/"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2})/) ||
                      html.match(/"post_date"\s*:\s*"(\d{4}-\d{2}-\d{2})/) ||
                      html.match(/datetime="(\d{4}-\d{2}-\d{2})/);
    const published_date = dateMatch ? dateMatch[1] : null;

    // Extract body content
    const bodyMatch = html.match(/<div[^>]*class="[^"]*body[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<div/i);
    let content = '';
    
    if (bodyMatch) {
      content = bodyMatch[1]
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/\s+/g, ' ')
        .trim();
      
      // Clean up common patterns
      content = content
        .replace(/^(Goodmorning|Good morning|Hello|Hi|Hey|everyone)!?\s*/gi, '')
        .replace(/^!+\s*/g, '')
        .replace(/^my friends!?\s*/gi, '')
        .replace(/Thanks for reading[^!]*!?\s*/gi, '')
        .replace(/Subscribe for free[^.]*\.?\s*/gi, '')
        .replace(/Subscribe\s*/g, '')
        .trim();
    }

    // Fallback: meta description
    if (!content || content.length < 100) {
      if (metadata.meta_description) content = metadata.meta_description;
    }

    // Extract H4 headings as topics
    const h4Matches = html.matchAll(/<h4[^>]*>([\s\S]*?)<\/h4>/gi);
    const topics = [...h4Matches]
      .map(m => m[1].replace(/<[^>]+>/g, ' ').trim())
      .filter(t => t.length > 3 && t.length < 200)
      .map(t => t
        .replace(/&amp;/g, '&')
        .replace(/&nbsp;/g, ' ')
        .replace(/&#\d+;/g, '')
        .replace(/\\?u[0-9A-Fa-f]{4}/g, '')
        .replace(/\s+/g, ' ')
        .replace(/^[^a-zA-Z0-9]+/, '')
        .trim()
      )
      .filter(t => t.length > 3);

    // Drop page chrome (comment headers, the recurring newsletter masthead) from stored topics
    const PAGE_CHROME = ['discussion about this post', 'global digital marketing & retail by alex'];
    const cleanTopics = topics.filter(t => !PAGE_CHROME.some(x => t.toLowerCase().includes(x)));

    // Build a descriptive title from meaningful topics
    const BOILERPLATE_TOPICS = ['discussion about this post', 'share', 'subscribe', 'global digital marketing & retail by alex'];
    const meaningfulTopics = cleanTopics.filter(
      t => !BOILERPLATE_TOPICS.some(bp => t.toLowerCase().includes(bp))
    );
    
    // Preserve authored headlines; topics are a fallback for generic mastheads.
    const title = chooseTitle(metadata.postTitle, meaningfulTopics);

    // Extract images
    const imgMatches = html.matchAll(/<img[^>]*src="(https:\/\/substackcdn\.com\/image\/fetch\/[^"]+)"/gi);
    const images = [...new Set([...imgMatches].map(m => m[1]))]
      .filter(img => !img.includes('avatar') && !img.includes('logo') && !img.includes('40,h_40'))
      .slice(0, 3);

    if (title && content && content.length > 50) {
      return {
        url,
        title,
        subtitle,
        meta_title: metadata.meta_title,
        meta_description: metadata.meta_description,
        content: content.slice(0, 5000),
        published_date,
        topics: cleanTopics,
        images
      };
    }
    return null;
  } catch (error) {
    console.error(`Error fetching ${url}:`, error);
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    // Only trusted indexing callers may modify the public archive.
    const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
    const cronSecret = Deno.env.get('LOVABLE_CRON_SECRET');
    if (!token || !(token === supabaseServiceKey || (cronSecret && token === cronSecret))) {
      return new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Parse request body for batch processing
    const schema = z.object({ startIndex: z.number().int().min(0).max(TOTAL_EDITIONS).default(0), batchSize: z.number().int().min(1).max(30).default(30) });
    let body: unknown;
    try {
      const text = await req.text();
      body = text.trim() ? JSON.parse(text) : {};
    } catch {
      return new Response(JSON.stringify({ success: false, error: 'Invalid JSON' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return new Response(JSON.stringify({ success: false, error: parsed.error.flatten().fieldErrors }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const { startIndex, batchSize } = parsed.data;

    // Get all article URLs by generating them
    const allUrls = generateAllArticleUrls();
    const totalArticles = allUrls.length;
    
    if (totalArticles === 0) {
      return new Response(
        JSON.stringify({ success: false, error: 'No article URLs generated' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const endIndex = Math.min(startIndex + batchSize, totalArticles);
    const batchUrls = allUrls.slice(startIndex, endIndex);
    
    console.log(`Processing batch ${startIndex}-${endIndex} of ${totalArticles} articles...`);

    const articles: Article[] = [];
    
    // Process articles in parallel batches of 5 for speed
    const parallelBatchSize = 5;
    for (let i = 0; i < batchUrls.length; i += parallelBatchSize) {
      const batch = batchUrls.slice(i, i + parallelBatchSize);
      const batchResults = await Promise.allSettled(
        batch.map((url: string) => parseArticle(url))
      );

      for (const result of batchResults) {
        if (result.status === 'fulfilled' && result.value) {
          articles.push(result.value);
        }
      }
    }

    console.log(`Successfully parsed ${articles.length} articles`);

    // Upsert articles to database
    let indexed = 0;
    for (const article of articles) {
      const { error } = await supabase
        .from('articles')
        .upsert(article, { onConflict: 'url' });
      
      if (!error) {
        indexed++;
      } else {
        console.error(`Error upserting article:`, error);
      }
    }

    console.log(`Indexed ${indexed} articles in this batch`);

    const hasMore = endIndex < totalArticles;
    const nextStartIndex = hasMore ? endIndex : null;

    return new Response(
      JSON.stringify({ 
        success: true, 
        batch: { start: startIndex, end: endIndex },
        processed: articles.length,
        indexed,
        hasMore,
        nextStartIndex,
        totalArticles
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Indexing error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
