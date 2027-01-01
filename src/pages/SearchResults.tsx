import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Globe, Frown } from 'lucide-react';
import { SearchBar } from '@/components/SearchBar';
import { SearchResult, type MatchedSection } from '@/components/SearchResult';
import { AISummary } from '@/components/AISummary';
import { RelatedArticles } from '@/components/RelatedArticles';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { TOPIC_SUGGESTIONS } from '@/lib/topics';
import { suggestTopics } from '../../supabase/functions/_shared/search-text';

interface Issue {
  id: string;
  title: string;
  url: string;
  published_date: string | null;
  images?: string[];
  sections: MatchedSection[];
}

interface Source { title: string; url: string }
interface RelatedIssue { id: string; title: string; url: string; topics?: string[] }

const SearchResults = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';
  
  const [results, setResults] = useState<Issue[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [related, setRelated] = useState<RelatedIssue[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [dateFilter, setDateFilter] = useState<'all' | '7d' | '30d' | '90d' | '1y'>('all');
  const [sortOrder, setSortOrder] = useState<'relevance' | 'newest' | 'oldest'>('relevance');
  const [searchError, setSearchError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const filterByDate = (articles: Issue[]) => {
    if (dateFilter === 'all') return articles;
    const days = { '7d': 7, '30d': 30, '90d': 90, '1y': 365 }[dateFilter];
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return articles.filter(a => a.published_date && new Date(a.published_date).getTime() >= cutoff);
  };

  const sortResults = (articles: Issue[]) => {
    if (sortOrder === 'relevance') return articles;
    const sorted = [...articles];
    sorted.sort((a, b) => {
      const da = a.published_date ? new Date(a.published_date).getTime() : 0;
      const db = b.published_date ? new Date(b.published_date).getTime() : 0;
      return sortOrder === 'newest' ? db - da : da - db;
    });
    return sorted;
  };

  const visibleResults = sortResults(filterByDate(results));

  useEffect(() => {
    let cancelled = false;
    const performSearch = async () => {
    if (!query.trim()) {
      setResults([]);
      setSummary(null);
      setRelated([]);
      setHasSearched(false);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setHasSearched(true);
    setSummary(null);
    setRelated([]);
    setResults([]);
    setSearchError(false);

    try {
      const { data, error } = await supabase.functions.invoke('search-issues', {
        body: { query }
      });

      if (error) throw error;
      if (!data?.success) throw new Error('Search unavailable');
      if (cancelled) return;

      setResults(data.results || []);
      setSummary(data.summary || null);
      setRelated(data.related || []);
      setSources(data.sources || []);
    } catch (error) {
      if (cancelled) return;
      console.error('Search error:', error);
      setSearchError(true);
      setResults([]);
      setSummary(null);
      setRelated([]);
    } finally {
      if (!cancelled) setIsLoading(false);
    }
    };
    performSearch();
    return () => { cancelled = true; };
  }, [query, retryCount]);

  const handleSearch = (newQuery: string) => {
    navigate(`/search?q=${encodeURIComponent(newQuery)}`);
  };


  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-5xl mx-auto px-5 sm:px-10 py-5 sm:py-8">
        {/* Header */}
        <header className="flex items-center gap-2 sm:gap-4 border-b border-border pb-5 mb-6 sm:mb-8">
          <Button variant="outline" size="icon" aria-label="Back to home"
            onClick={() => navigate('/')}
            className="p-1.5 sm:p-2 border-2 border-border hover:border-accent hover:text-accent transition-colors flex-shrink-0"
          >
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </Button>
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Globe className="w-4 h-4 sm:w-5 sm:h-5 text-accent flex-shrink-0" />
            <span className="font-display text-lg sm:text-xl truncate">Crossborder Alex</span>
          </div>
        </header>

        {/* Search Bar */}
        <div className="mb-6 sm:mb-8">
          <SearchBar 
            onSearch={handleSearch} 
            isLoading={isLoading}
            initialQuery={query}
          />
        </div>

        {/* Results */}
        <main>
          {isLoading ? (
            <div className="py-12 sm:py-20 text-center">
              <div className="inline-flex items-center gap-2 sm:gap-3 text-muted-foreground font-body text-lg sm:text-xl">
                <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-accent border-t-transparent animate-spin" />
                <span className="uppercase">Searching with AI...</span>
              </div>
            </div>
          ) : searchError ? (
            <div className="py-12 text-center" role="alert">
              <h2 className="font-display text-lg text-foreground mb-3">Search is temporarily unavailable</h2>
              <Button onClick={() => setRetryCount(value => value + 1)}>Try again</Button>
            </div>
          ) : hasSearched && results.length === 0 ? (
            <div className="py-12 sm:py-20 text-center px-2">
              <Frown className="w-10 h-10 sm:w-12 sm:h-12 text-muted-foreground/50 mx-auto mb-4" />
              <h2 className="font-display text-lg sm:text-xl text-foreground mb-3">Nothing in the archive matches this well</h2>
              <p className="font-body text-base text-muted-foreground mb-6">
                Rather than show weak results, here are three topics the archive does cover:
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {suggestTopics(query, TOPIC_SUGGESTIONS.map(topic => topic.label)).map((topic) => (
                  <Button key={topic} variant="outline" onClick={() => handleSearch(topic)}>
                    {topic}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {results.length > 0 && (
                <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <p className="font-body text-sm text-muted-foreground">
                    {visibleResults.length} of {results.length} edition{results.length !== 1 ? 's' : ''} for "{query}"
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value as typeof dateFilter)}
                      className="bg-card border border-border rounded-full px-3 py-1.5 text-xs sm:text-sm text-foreground hover:border-primary/30 focus:border-primary outline-none transition-colors"
                      aria-label="Filter by date"
                    >
                      <option value="all">All time</option>
                      <option value="7d">Last 7 days</option>
                      <option value="30d">Last 30 days</option>
                      <option value="90d">Last 90 days</option>
                      <option value="1y">Last year</option>
                    </select>
                    <select
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
                      className="bg-card border border-border rounded-full px-3 py-1.5 text-xs sm:text-sm text-foreground hover:border-primary/30 focus:border-primary outline-none transition-colors"
                      aria-label="Sort results"
                    >
                      <option value="relevance">Most relevant</option>
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                    </select>
                  </div>
                </div>
              )}

              {/* AI Summary */}
              {isLoading ? (
                <div className="mb-6">
                  <AISummary summary="" isLoading />
                </div>
              ) : summary && dateFilter === 'all' ? (
                <div className="mb-6">
                  <AISummary 
                    summary={summary} 
                    sources={sources}
                  />
                </div>
              ) : null}

              {visibleResults.length === 0 && results.length > 0 && (
                <div className="py-6 text-center">
                  <p className="font-body text-sm text-muted-foreground">No editions match these filters.</p>
                  <Button variant="link" onClick={() => setDateFilter('all')}>Clear filters</Button>
                </div>
              )}

              <div className="animate-stagger">
                {visibleResults.map((issue) => (
                  <SearchResult
                    key={issue.id}
                    title={issue.title}
                    url={issue.url}
                    publishedDate={issue.published_date || undefined}
                    sections={issue.sections}
                    images={issue.images}
                    searchQuery={query}
                  />
                ))}
              </div>

              {/* Related Articles */}
              <RelatedArticles articles={related} />
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default SearchResults;
