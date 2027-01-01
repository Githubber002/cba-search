CREATE TABLE public.issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  url text NOT NULL,
  title text NOT NULL,
  subtitle text,
  published_date date,
  images text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.issues TO anon, authenticated;
GRANT ALL ON public.issues TO service_role;
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Issues are publicly readable" ON public.issues FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.issue_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  seq integer NOT NULL,
  heading text NOT NULL,
  content text NOT NULL DEFAULT '',
  issue_context text NOT NULL DEFAULT '',
  fts tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', heading), 'A') ||
    setweight(to_tsvector('english', issue_context), 'B') ||
    setweight(to_tsvector('english', content), 'C')
  ) STORED,
  UNIQUE (issue_id, seq)
);
CREATE INDEX issue_sections_fts_idx ON public.issue_sections USING gin (fts);
GRANT SELECT ON public.issue_sections TO anon, authenticated;
GRANT ALL ON public.issue_sections TO service_role;
ALTER TABLE public.issue_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Issue sections are publicly readable" ON public.issue_sections FOR SELECT TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION public.search_sections(search_query text, max_results integer DEFAULT 40)
RETURNS TABLE(section_id uuid, issue_id uuid, seq integer, heading text, content text, title text, subtitle text, url text, published_date date, images text[], rank real)
LANGUAGE sql STABLE SET search_path = public
AS $$
  WITH q AS (
    SELECT CASE
      WHEN trim(search_query) LIKE '"%"' AND length(trim(search_query)) > 2
        THEN phraseto_tsquery('english', trim(both '"' from trim(search_query)))
      ELSE websearch_to_tsquery('english', search_query)
    END AS tsq
  )
  SELECT s.id, s.issue_id, s.seq, s.heading, s.content, i.title, i.subtitle, i.url, i.published_date, i.images,
         ts_rank_cd('{0.1, 0.2, 0.4, 1.0}', s.fts, q.tsq, 1)::real AS rank
  FROM public.issue_sections s
  JOIN public.issues i ON i.id = s.issue_id
  CROSS JOIN q
  WHERE s.fts @@ q.tsq
  ORDER BY rank DESC, i.published_date DESC NULLS LAST, s.seq
  LIMIT LEAST(GREATEST(max_results, 1), 100);
$$;
REVOKE EXECUTE ON FUNCTION public.search_sections(text, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.search_sections(text, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.upsert_issue(p_issue jsonb, p_sections jsonb)
RETURNS uuid
LANGUAGE plpgsql SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  INSERT INTO public.issues (slug, url, title, subtitle, published_date, images)
  VALUES (
    p_issue->>'slug', p_issue->>'url', p_issue->>'title', nullif(p_issue->>'subtitle', ''),
    (p_issue->>'published_date')::date,
    coalesce(ARRAY(SELECT jsonb_array_elements_text(coalesce(p_issue->'images', '[]'::jsonb))), '{}')
  )
  ON CONFLICT (slug) DO UPDATE SET
    url = excluded.url, title = excluded.title, subtitle = excluded.subtitle,
    published_date = excluded.published_date, images = excluded.images, updated_at = now()
  RETURNING id INTO v_id;

  DELETE FROM public.issue_sections WHERE issue_id = v_id;
  INSERT INTO public.issue_sections (issue_id, seq, heading, content, issue_context)
  SELECT v_id, t.ord::integer, t.e->>'heading', coalesce(t.e->>'content', ''),
         concat_ws(' ', p_issue->>'title', p_issue->>'subtitle')
  FROM jsonb_array_elements(p_sections) WITH ORDINALITY AS t(e, ord);
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.upsert_issue(jsonb, jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_issue(jsonb, jsonb) TO service_role;