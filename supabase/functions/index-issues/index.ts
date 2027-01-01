import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { generateEmbeddings } from 'npm:@lovable.dev/ai-gateway@0.4.1';
import type {} from '../_shared/ai-gateway/models.d.ts';
import { authenticateCronRequest } from '../_shared/cron-auth.ts';
import { buildSections, decodeText, sitemapSlugs } from '../_shared/issue-sections.ts';

const SITE = 'https://www.crossborderalex.com';
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Fetch with up to 4 attempts; waits grow, and Substack's "too many requests" answer is respected. */
async function fetchWithRetry(url: string, attempts = 4): Promise<Response> {
  let lastError = 'unknown error';
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) await sleep(Math.min(1500 * 2 ** (attempt - 1), 12000));
    try {
      const response = await fetch(url, { headers: { Accept: 'application/json, text/xml, */*' } });
      if (response.ok) return response;
      lastError = `HTTP ${response.status}`;
      await response.body?.cancel();
      if (response.status === 404) break;
      const retryAfter = Number(response.headers.get('retry-after'));
      if (response.status === 429 && retryAfter > 0) await sleep(Math.min(retryAfter * 1000, 20000));
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
  }
  throw new Error(`${url}: ${lastError}`);
}

const PostSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().nullish(),
  post_date: z.string().min(10),
  canonical_url: z.string().url(),
  body_html: z.string().min(1),
  cover_image: z.string().nullish(),
});

async function indexIssue(supabase: ReturnType<typeof createClient>, slug: string) {
  const response = await fetchWithRetry(`${SITE}/api/v1/posts/${encodeURIComponent(slug)}`);
  const post = PostSchema.parse(await response.json());
  const sections = buildSections(post.body_html);
  if (!sections.length) throw new Error('no sections found');
  const bodyImages = [...post.body_html.matchAll(/<img\b[^>]*\bsrc="(https:\/\/[^"]+)"/gi)].map(match => decodeText(match[1]));
  const images = [...new Set([post.cover_image, ...bodyImages].filter((src): src is string => !!src))].slice(0, 3);
  const { error } = await supabase.rpc('upsert_issue', {
    p_issue: {
      slug,
      url: post.canonical_url,
      title: decodeText(post.title),
      subtitle: post.subtitle ? decodeText(post.subtitle) : '',
      published_date: post.post_date.slice(0, 10),
      images,
    },
    p_sections: sections,
  });
  if (error) throw new Error(error.message);
  return sections.length;
}

/** Give every section that has none yet an embedding, so it can be found by meaning. */
async function embedMissing(supabase: ReturnType<typeof createClient>, max: number) {
  let embedded = 0;
  while (embedded < max) {
    const { data, error } = await supabase.from('issue_sections')
      .select('id, heading, content, issues(title)').is('embedding', null).order('id').limit(20);
    if (error) throw new Error(error.message);
    if (!data.length) break;
    const rows = data as unknown as { id: string; heading: string; content: string; issues: { title: string } | null }[];
    const response = await generateEmbeddings({
      model: 'google/gemini-embedding-2',
      input: rows.map(row => `${row.issues?.title ?? ''}\n${row.heading}\n${row.content}`.trim()),
    });
    const payload = response.data.map(item => ({
      id: rows[item.index].id,
      embedding: typeof item.embedding === 'string' ? item.embedding : JSON.stringify(item.embedding),
    }));
    const { error: saveError } = await supabase.rpc('set_section_embeddings', { p_embeddings: payload });
    if (saveError) throw new Error(saveError.message);
    embedded += rows.length;
  }
  const { count } = await supabase.from('issue_sections').select('id', { count: 'exact', head: true }).is('embedding', null);
  return { embedded, missing: count ?? 0 };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    // Only trusted indexing callers may change the public archive.
    const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
    if (!token || token !== serviceKey) {
      if (authenticateCronRequest(req)) return json({ success: false, error: 'Unauthorized' }, 401);
    }

    let body: unknown = {};
    try {
      const text = await req.text();
      if (text.trim()) body = JSON.parse(text);
    } catch {
      return json({ success: false, error: 'Invalid JSON' }, 400);
    }
    const parsed = z.object({
      mode: z.enum(['new', 'all', 'embed']).default('new'),
      offset: z.number().int().min(0).default(0),
      limit: z.number().int().min(1).max(10).default(5),
    }).safeParse(body);
    if (!parsed.success) return json({ success: false, error: parsed.error.flatten().fieldErrors }, 400);
    const { mode, offset, limit } = parsed.data;

    const supabase = createClient(supabaseUrl, serviceKey);
    const slugs = sitemapSlugs(await (await fetchWithRetry(`${SITE}/sitemap.xml`)).text());
    if (!slugs.length) throw new Error('The sitemap lists no posts');

    const indexed = new Set<string>();
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from('issues').select('slug').order('slug').range(from, from + 999);
      if (error) throw new Error(error.message);
      data.forEach(row => indexed.add(row.slug as string));
      if (data.length < 1000) break;
    }

    // "new" only touches issues that are not indexed yet; "all" refreshes a window of the sitemap.
    const pending = mode === 'new' ? slugs.filter(slug => !indexed.has(slug)) : slugs.slice(offset);
    const batch = mode === 'embed' ? [] : pending.slice(0, limit);
    const done: { slug: string; sections: number }[] = [];
    const failed: { slug: string; error: string }[] = [];
    for (const [i, slug] of batch.entries()) {
      if (i > 0) await sleep(600);
      try {
        done.push({ slug, sections: await indexIssue(supabase, slug) });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`Indexing failed for ${slug}: ${message}`);
        failed.push({ slug, error: message });
      }
    }

    // Also covers sections left without an embedding by an earlier failed run.
    let embeddings: { embedded: number; missing: number } | { error: string };
    try {
      embeddings = await embedMissing(supabase, 120);
    } catch (error) {
      embeddings = { error: error instanceof Error ? error.message : String(error) };
      console.error('Embedding failed:', embeddings.error);
    }

    return json({
      success: true, mode, embeddings, totalInSitemap: slugs.length, done, failed,
      remaining: pending.length - batch.length,
      nextOffset: mode === 'all' && pending.length > batch.length ? offset + batch.length : null,
    });
  } catch (error) {
    console.error('Indexing error:', error);
    return json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' }, 500);
  }
});
