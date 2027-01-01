# Architecture rules
- Share pure search-text helpers between the search function and results UI in `supabase/functions/_shared/search-text.ts` so passage selection and query matching stay consistent.
- Guard asynchronous search responses against query changes so older responses cannot replace the current results.
- Search runs on sections (`issue_sections`), not whole issues: keyword matches on the keyword form of the query are merged with embedding matches, an AI step scores the candidates, and only scores passing `isGoodMatch` are returned, so weak results are never shown.
- Embed stored sections and search queries with the same model and native vector size (`google/gemini-embedding-2`, 3072), because vectors from different models cannot be compared.
- The indexer takes post addresses from the sitemap and content (title, subtitle, post_date, body) from the Substack posts API; never derive addresses from edition numbers or scrape page HTML, since slugs do not follow one pattern.
- Section splitting and closing-text removal live in `supabase/functions/_shared/issue-sections.ts` as pure, tested helpers, so indexing rules can be checked without calling Substack.
- The section index (`issues`, `issue_sections`, `index-issues`, `search-issues`) sits beside the legacy one (`articles`, `index-articles`, `semantic-search`); keep the legacy pieces until the published site no longer calls them.
- Call AI models through `@lovable.dev/ai-gateway` (types generated into `supabase/functions/_shared/ai-gateway`), not raw HTTP, so model contracts are type-checked.
