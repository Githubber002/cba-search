import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { FEATURED_ISSUE_SLUGS, pickRandomItems } from '@/lib/featured-issues';

async function loadFeaturedIssues() {
  const { data, error } = await supabase
    .from('issues')
    .select('id, title, url, published_date')
    .in('slug', FEATURED_ISSUE_SLUGS);

  if (error) throw error;
  return pickRandomItems(data ?? [], 4);
}

export const FeaturedIssues = () => {
  const { data: issues = [], isPending, isError } = useQuery({
    queryKey: ['homepage-featured-issues'],
    queryFn: loadFeaturedIssues,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  return (
    <section className="w-full mt-12 sm:mt-14 animate-fade-in-up" style={{ animationDelay: '425ms' }} aria-labelledby="featured-issues-heading">
      <h2 id="featured-issues-heading" className="font-display text-2xl sm:text-3xl text-foreground mb-5">
        Good places to start
      </h2>

      {isError ? (
        <p className="text-sm text-muted-foreground">These editions could not be loaded right now.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {isPending
            ? Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="h-44 rounded-lg border border-border bg-card animate-pulse" aria-hidden="true" />
              ))
            : issues.map((issue) => (
                <a
                  key={issue.id}
                  href={issue.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full min-h-44 flex-col rounded-lg border border-border bg-card p-5 shadow-soft transition-colors hover:border-primary/40 hover:shadow-elevated"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-lg text-foreground leading-snug group-hover:text-primary transition-colors">
                      {issue.title}
                    </h3>
                    <ArrowUpRight className="w-4 h-4 flex-shrink-0 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  {issue.published_date && (
                    <p className="mt-auto pt-5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="w-3.5 h-3.5" />
                      <time dateTime={issue.published_date}>
                        {format(new Date(issue.published_date), 'MMM d, yyyy')}
                      </time>
                    </p>
                  )}
                </a>
              ))}
        </div>
      )}
    </section>
  );
};
