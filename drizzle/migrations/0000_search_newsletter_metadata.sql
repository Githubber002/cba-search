ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS meta_title text, ADD COLUMN IF NOT EXISTS meta_description text;
CREATE OR REPLACE FUNCTION public.articles_fts_trigger() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
NEW.fts := setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') || setweight(to_tsvector('english', coalesce(NEW.meta_title, '')), 'B') || setweight(to_tsvector('english', coalesce(NEW.subtitle, '')), 'B') || setweight(to_tsvector('english', coalesce(NEW.meta_description, '')), 'B') || setweight(to_tsvector('english', coalesce(array_to_string(NEW.topics, ' '), '')), 'B') || setweight(to_tsvector('english', coalesce(NEW.content, '')), 'C');
RETURN NEW;
END; $$;
CREATE TABLE public.article_metadata_refresh (url text PRIMARY KEY, post_title text, subtitle text, meta_title text, meta_description text, authored_title boolean NOT NULL);
GRANT ALL ON public.article_metadata_refresh TO service_role;
ALTER TABLE public.article_metadata_refresh ENABLE ROW LEVEL SECURITY;