CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

ALTER TABLE public.issue_sections ADD COLUMN embedding extensions.vector(3072);

CREATE OR REPLACE FUNCTION public.match_sections(query_embedding extensions.vector(3072), max_results integer DEFAULT 40)
RETURNS TABLE(section_id uuid, issue_id uuid, seq integer, heading text, content text, title text, subtitle text, url text, published_date date, images text[], rank real)
LANGUAGE sql STABLE SET search_path = public, extensions
AS $$
  SELECT s.id, s.issue_id, s.seq, s.heading, s.content, i.title, i.subtitle, i.url, i.published_date, i.images,
         (1 - (s.embedding <=> query_embedding))::real AS rank
  FROM public.issue_sections s
  JOIN public.issues i ON i.id = s.issue_id
  WHERE s.embedding IS NOT NULL
  ORDER BY s.embedding <=> query_embedding
  LIMIT LEAST(GREATEST(max_results, 1), 100);
$$;
REVOKE EXECUTE ON FUNCTION public.match_sections(extensions.vector, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.match_sections(extensions.vector, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.set_section_embeddings(p_embeddings jsonb)
RETURNS integer
LANGUAGE plpgsql SET search_path = public, extensions
AS $$
DECLARE
  v_count integer;
BEGIN
  UPDATE public.issue_sections s
  SET embedding = (e->>'embedding')::extensions.vector(3072)
  FROM jsonb_array_elements(p_embeddings) AS e
  WHERE s.id = (e->>'id')::uuid;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.set_section_embeddings(jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_section_embeddings(jsonb) TO service_role;