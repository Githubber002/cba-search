import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Sparkles, Database, ArrowRight } from 'lucide-react';
import bannerBg from '@/assets/banner-bg.png';
import { SearchBar } from '@/components/SearchBar';
import { FeaturedIssues } from '@/components/FeaturedIssues';
import { supabase } from '@/integrations/supabase/client';
import { EXAMPLE_SEARCHES, COUNTRY_SEARCHES, HOMEPAGE_TOPICS } from '@/lib/topics';

const Index = () => {
  const navigate = useNavigate();
  const [articleCount, setArticleCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // The number shown on the page is the real number of indexed issues.
    supabase.from('issues').select('id', { count: 'exact', head: true }).then(({ count }) => {
      if (!cancelled) setArticleCount(count ?? null);
    });
    return () => { cancelled = true; };
  }, []);

  const handleSearch = (query: string) => {
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="container max-w-6xl mx-auto px-5 sm:px-10 py-6 sm:py-8 relative z-10">
        {/* Header */}
        <header className="flex flex-wrap justify-between items-center gap-4 border-b border-border pb-6 mb-10 sm:mb-14">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Globe className="w-7 h-7 sm:w-8 sm:h-8 text-primary" />
              <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-accent rounded-full animate-globe-pulse" />
            </div>
            <span className="font-display text-lg sm:text-xl text-foreground">
              Crossborder Alex
            </span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-transparent rounded-md">
            <Database className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {articleCount === null ? 'Newsletter archive' : `${articleCount} issues indexed`}
            </span>
          </div>
        </header>

        {/* Hero */}
        <main className="flex flex-col items-start text-left pt-2 pb-12 sm:pb-16">
          <div className="animate-fade-in-up">
            <div className="inline-flex items-center gap-2 text-primary text-xs uppercase tracking-[0.18em] font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              The Crossborder Alex research desk
            </div>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl text-foreground leading-tight mb-5 text-balance animate-fade-in-up max-w-3xl" style={{ animationDelay: '100ms' }}>
            Global commerce.
            <span className="text-primary block mt-1">A world of perspectives.</span>
          </h1>

          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mb-8 animate-fade-in-up leading-relaxed" style={{ animationDelay: '200ms' }}>
            Search {articleCount === null ? 'every edition' : `${articleCount} editions`} of Alex Baar’s newsletter. Find ideas, firsthand observations and practical insights on marketing, retail, AI and international growth.
          </p>

          <div className="w-full max-w-3xl animate-fade-in-up" style={{ animationDelay: '300ms' }}>
            <SearchBar 
              onSearch={handleSearch} 
              isLoading={isLoading}
              autoFocus
              size="large"
            />
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <span className="text-muted-foreground">Try one of these</span>
              {EXAMPLE_SEARCHES.map(query => (
                <button
                  key={query}
                  type="button"
                  onClick={() => handleSearch(query)}
                  className="text-primary text-left hover:underline underline-offset-4"
                >
                  {query}
                </button>
              ))}
            </div>
          </div>

          {/* Country and topic shortcuts */}
          <div className="mt-8 animate-fade-in-up w-full max-w-3xl space-y-6" style={{ animationDelay: '400ms' }}>
            <section aria-labelledby="explore-country">
              <h2 id="explore-country" className="text-xs uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
                <span className="w-8 h-px bg-border" />
                Explore a country
                <span className="w-8 h-px bg-border" />
              </h2>
              <div className="flex flex-wrap justify-start gap-2">
                {COUNTRY_SEARCHES.map(({ label, icon, query }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleSearch(query)}
                    className="group px-3 py-1.5 bg-card rounded-md border border-border text-xs sm:text-sm text-muted-foreground hover:text-primary hover:border-primary transition-all flex items-center gap-2"
                  >
                    <span aria-hidden="true">{icon}</span>
                    {label}
                    <ArrowRight className="w-3 h-3 opacity-0 -ml-1 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                  </button>
                ))}
              </div>
            </section>
            <section aria-labelledby="explore-topic">
            <h2 id="explore-topic" className="text-xs uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
              <span className="w-8 h-px bg-border" />
              Explore a topic
              <span className="w-8 h-px bg-border" />
            </h2>
            <div className="flex flex-wrap justify-start gap-2">
              {HOMEPAGE_TOPICS.map(({ label, icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleSearch(label)}
                  className="group px-3 py-1.5 bg-card rounded-md border border-border text-xs sm:text-sm text-muted-foreground hover:text-primary hover:border-primary transition-all flex items-center gap-2"
                >
                  <span aria-hidden="true">{icon}</span>
                  {label}
                  <ArrowRight className="w-3 h-3 opacity-0 -ml-1 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                </button>
              ))}
            </div>
            </section>
          </div>

          <FeaturedIssues />

          {/* Archive banner with background image */}
          <div
            className="relative mt-10 w-full rounded-lg overflow-hidden animate-fade-in-up"
            style={{ animationDelay: '450ms' }}
          >
            <img
              src={bannerBg}
              alt=""
              className="w-full h-28 sm:h-32 object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-foreground/90 via-foreground/60 to-transparent" />
            <a
              href="https://www.crossborderalex.com/archive"
              target="_blank"
              rel="noopener noreferrer"
              className="absolute inset-0 flex items-center justify-between gap-4 px-6 group"
            >
              <div>
                <p className="text-base sm:text-lg font-display font-medium text-primary-foreground drop-shadow-md">Browse the full newsletter archive</p>
                <p className="text-xs sm:text-sm text-primary-foreground/80 mt-1">Read all editions on crossborderalex.com</p>
              </div>
              <ArrowRight className="w-6 h-6 text-primary-foreground/80 group-hover:text-primary-foreground group-hover:translate-x-1 transition-all flex-shrink-0" />
            </a>
          </div>
        </main>

        <p className="mb-8 text-center text-sm text-muted-foreground">
          Made by Alex Baar.{' '}
          <a
            href="https://www.crossborderalex.com/about"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline font-medium"
          >
            Read more about me
          </a>
          , or{' '}
          <a
            href="https://www.crossborderalex.com/p/helloooo-global-marketing-and-e-commerce"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline font-medium"
          >
            see what AI says about me
          </a>
          {' '}after reading 166 issues.
        </p>

        {/* Footer */}
        <footer className="text-center text-sm text-muted-foreground flex flex-col items-center gap-3">
          <div className="flex items-center gap-3 opacity-60">
            <span className="w-8 h-px bg-border" />
            <span>Connecting markets worldwide</span>
            <span className="w-8 h-px bg-border" />
          </div>
          <p>
            Powered by{' '}
            <a 
              href="https://www.crossborderalex.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-primary hover:underline font-medium"
            >
              crossborderalex.com
            </a>
            {' '}newsletter archive
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Index;
