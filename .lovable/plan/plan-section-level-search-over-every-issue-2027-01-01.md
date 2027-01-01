# Plan: section-level search over every issue

The current design stays as it is. Only the seven points below change.

## What I checked

- The sitemap lists 167 post addresses containing /p/. Without "helloooo-global-marketing-and-e-commerce" that is 166 issues; the search index holds 164 today, so 2 are missing.
- The post address `/api/v1/posts/{slug}` returns title, subtitle, post_date, canonical_url and body_html (tested on issue 166). Section headings in body_html are h4 headings.
- A weekly job already exists (Sundays 21:00 UTC), but it works from guessed addresses and a fixed issue count.
- The homepage already reads its issue count from the database.

## 1. Index all issues

- The backend indexing function reads the sitemap and keeps only addresses containing /p/. The guessed address patterns, the fixed issue total and the hand-kept exception list are removed.
- Each post is loaded from `/api/v1/posts/{slug}`, using title, subtitle, post_date, canonical_url and body_html.
- Posts are handled a few at a time (5 per run), with a pause between requests. A failed request is retried up to 4 times with growing waits, which also covers the "too many requests" answers Substack gave earlier. A post that still fails is recorded and picked up on the next run.
- One full run over the archive replaces the current content, so every issue has clean text and sections.

## 2. Skip and clean

- "helloooo-global-marketing-and-e-commerce" is never indexed.
- Repeated closing text is removed before indexing: "Thanks for reading", "Archive", "My vibe coded search engine", the American Express text, and subscribe/share buttons.

## 3. Sections

- Each issue is split at its headings. Text before the first heading becomes an "Introduction" section.
- Each section is stored and searchable on its own, with its heading weighted above its text and the issue title and subtitle included so issue-level words still match.
- Search ranks sections, so the right part of an issue comes first.

## 4. Results

Each result shows, in the current card style:

- issue title
- date
- the matching section heading
- a short text with the match highlighted
- a link to the issue

When several sections of one issue match, they are grouped under that issue (best section first, up to three), so one issue does not fill the page. The "What the archive says" answer keeps working and draws on the matching sections.

## 5. Weekly automatic update

- The existing weekly job stays weekly (once a week, Sunday evening) and calls the new indexing function.
- It compares the sitemap with what is already indexed and adds only the new issues. Old issues are not indexed again.

## 6. Real issue count

- The count on the homepage keeps coming from the database and will count issues, not sections.
- I will check all page text and the page's search-engine description for any fixed number and remove it.

## 7. No good match

- When no section matches well enough, the page says that nothing in the archive matches well and offers three topics to try, instead of listing weak results.
- The three topics are the ones closest to the search words where possible, otherwise three well-covered topics from the archive.

## Technical details

- New table `public.article_sections` (article_id, position, heading, content, fts) with public read access, like `articles`; writes only from the backend. Index on article_id and a GIN index on fts.
- `articles` gains a `slug` column (unique) so new issues are detected by slug against the sitemap.
- New database function `search_sections(search_query, max_results)` returning section rows joined to their issue, with rank; `search_articles` stays until the page is switched over.
- `index-articles` is rewritten around sitemap + posts API, keeps its trusted-caller check, and accepts `mode: "new" | "all"` plus a cursor for batches.
- Section splitting and footer cleaning live in a pure helper under `supabase/functions/_shared/` with tests; the "no good match" threshold is a tested rule as well.
- `semantic-search` switches to sections for ranking, excerpts and citations.
- `SearchResult.tsx` and `SearchResults.tsx` get the section heading line and the no-match state; styling is untouched.
- The staging table `article_metadata_refresh` is no longer needed and would be dropped (asks for your confirmation when run).

## Not included

- No design changes, no publishing, no change to the site address.
