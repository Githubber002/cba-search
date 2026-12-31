import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Sparkles, Database, ArrowRight } from 'lucide-react';
import bannerBg from '@/assets/banner-bg.png';
import { SearchBar } from '@/components/SearchBar';
import { supabase } from '@/integrations/supabase/client';

const Index = () => {
  const navigate = useNavigate();
  const [articleCount, setArticleCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchArticleCount = async () => {
      const { count } = await supabase
        .from('articles')
        .select('*', { count: 'exact', head: true });
      setArticleCount(count || 0);
    };

    fetchArticleCount();

    // Refresh the count whenever articles are inserted/updated/deleted
    // (e.g. after a new edition is indexed), but debounce bursts.
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const queueArticleCountRefresh = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(fetchArticleCount, 300);
    };

    const channel = supabase
      .channel('articles-count')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'articles' },
        queueArticleCountRefresh
      )
      .subscribe();

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      supabase.removeChannel(channel);
    };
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
              {articleCount} articles indexed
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
            Search {articleCount} editions of Alex Baar’s newsletter. Find ideas, firsthand observations and practical insights on marketing, retail, AI and international growth.
          </p>

          <div className="w-full max-w-3xl animate-fade-in-up" style={{ animationDelay: '300ms' }}>
            <SearchBar 
              onSearch={handleSearch} 
              isLoading={isLoading}
              autoFocus
              size="large"
            />
          </div>

          {/* Category chips */}
          <div className="mt-8 animate-fade-in-up max-w-3xl" style={{ animationDelay: '400ms' }}>
            <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
              <span className="w-8 h-px bg-border" />
              Explore a topic
              <span className="w-8 h-px bg-border" />
            </p>
            <div className="flex flex-wrap justify-start gap-2">
              {[
                { label: 'international expansion', icon: '🌍' },
                { label: 'AI in retail', icon: '🤖' },
                { label: 'cross-cultural marketing', icon: '🎯' },
                { label: 'e-commerce Asia', icon: '🏮' },
                { label: 'Shenzhen, China', icon: '🇨🇳' },
                { label: 'Japan', icon: '🇯🇵' },
                { label: 'localization', icon: '🌐' },
                { label: 'social commerce', icon: '📱' },
                { label: 'logistics China', icon: '📦' },
                { label: 'consumer trends', icon: '📈' },
                { label: 'Thailand', icon: '🇹🇭' },
                { label: 'South Korea', icon: '🇰🇷' }
              ].map(({ label, icon }) => (
                <button
                  key={label}
                  onClick={() => handleSearch(label)}
                  className="group px-3 py-1.5 bg-card rounded-md border border-border text-xs sm:text-sm text-muted-foreground hover:text-primary hover:border-primary transition-all flex items-center gap-2"
                >
                  <span>{icon}</span>
                  {label}
                  <ArrowRight className="w-3 h-3 opacity-0 -ml-1 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                </button>
              ))}
            </div>
          </div>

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

        {/* Reader profile / "what jobs fit Alex" — synthesized from the indexed archive */}
        <section className="mb-16 sm:mb-24 animate-fade-in-up" style={{ animationDelay: '500ms' }}>
          <div className="bg-card border-t-2 border-primary rounded-lg p-6 sm:p-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-accent/10 text-accent rounded-full text-xs font-medium mb-2">
              <Sparkles className="w-3 h-3" />
              Synthesized from {articleCount} editions
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              AI-analyzed by reading every edition in the archive.
            </p>
            <h2 className="font-display text-2xl sm:text-3xl text-foreground mb-3">
              About Alex Baar
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-6">
              After {articleCount} editions, the archive reads as distinctly global-first and Asia-deep — China,
              Korea, Japan, SEA, India, MENA and LATAM all show up weekly — paired with a strong
              <span className="text-foreground font-medium"> European commerce</span> backbone.
              That makes the profile especially valuable as an <span className="text-foreground font-medium">inbound-to-Europe</span> bridge:
              helping brands and governments outside the EU understand how to sell into, partner
              with, or expand into European markets. Cross-functional by instinct: performance
              marketing, SEO, UX, product discovery, retail, payments and AI tooling sit side by
              side. The tone is opinionated and practical — issues get framed, judged and
              prescribed rather than merely reported. AI is treated as a tool, not a trend. And
              culture is handled as a first-class variable in commerce, not an afterthought.
              Flexible on location and <span className="text-foreground font-medium">open to relocating abroad</span> for the right mandate.
            </p>


            <h3 className="font-display text-lg text-foreground mb-3">Roles that fit that profile</h3>
            <ul className="grid sm:grid-cols-2 gap-3 mb-6">
              {[
                { t: 'International Growth Lead / Strategic Operator', d: 'Hands-on in APAC, MENA, LATAM — effective in orgs with low politics and high autonomy.' },
                { t: 'Cross-border / Marketplace Strategy Lead', d: 'Amazon, Shopify, TikTok Shop, Mercado Libre — platform or brand side.' },
                { t: 'Director of Digital / Omnichannel', d: 'Retailers where online ↔ offline really matters.' },
                { t: 'Principal Product Manager, International', d: 'Discovery vocabulary plus global market sense — a rare combo.' },
                { t: 'Marketing Engineer', d: 'Connects marketing strategy with data, automation and AI — turning tools and experiments into practical commerce improvements.' },
                { t: 'AI-for-Commerce Advisor / Fractional CMO', d: 'The weekly synthesis reads like client-grade strategy work.' },
                { t: 'Subject Matter Expert — Cross-border Commerce', d: 'Go-to internal expert for global e-commerce, marketplaces and localization decisions.' },
                { t: 'Country / Regional Expert — APAC, MENA, LATAM & Europe', d: 'Deep on-the-ground reading of China, Korea, Japan, SEA, India, Gulf, LATAM and European markets.' },
                { t: 'Inbound-to-Europe Expansion Lead', d: 'Helping non-EU brands, marketplaces and trade bodies enter and scale across European markets.' },
                { t: 'Business Expert / Commercial Strategist', d: 'Translates market signals into pricing, channel mix and go-to-market calls. Open to relocating.' },
                { t: 'Editor / Analyst at a Commerce Research Outlet', d: 'The archive functions as a research portfolio.' },
              ].map((r) => (
                <li key={r.t} className="flex gap-3 p-4 bg-background rounded-md border border-border">
                  <ArrowRight className="w-4 h-4 text-primary flex-shrink-0 mt-1" />
                  <div>
                    <p className="font-medium text-foreground text-sm">{r.t}</p>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{r.d}</p>
                  </div>
                </li>
              ))}
            </ul>

            <p className="text-sm text-muted-foreground italic border-l-2 border-primary pl-4">
              The honest read: a <span className="text-foreground font-medium">generalist</span> and <span className="text-foreground font-medium">connective operator</span> —
              someone who naturally sits between regions, between functions, and between AI and humans.
              A poor fit for single-market IC roles; a strong match for international scale-ups,
              marketplaces and advisory work.
            </p>
          </div>
        </section>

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
