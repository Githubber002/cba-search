import { Sparkles, ExternalLink } from 'lucide-react';

interface Source {
  title: string;
  url: string;
}

interface AISummaryProps {
  summary: string;
  sources?: Source[];
  isLoading?: boolean;
}

export const AISummary = ({ summary, sources, isLoading }: AISummaryProps) => {
  if (isLoading) {
    return (
      <div className="p-5 sm:p-7 bg-card border border-border border-l-4 border-l-primary rounded-lg animate-pulse">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary uppercase tracking-wide">What Alex wrote about this</span>
        </div>
        <div className="space-y-2">
          <div className="h-4 bg-primary/10 rounded w-full" />
          <div className="h-4 bg-primary/10 rounded w-4/5" />
          <div className="h-4 bg-primary/10 rounded w-3/5" />
        </div>
      </div>
    );
  }

  if (!summary) return null;

  // Turn [1], [2] citations into links to their sources and **bold** marks into bold text.
  const renderSummaryWithCitations = () =>
    summary.split(/(\*\*[^*]+\*\*|\[\d+\])/g).map((part, key) => {
      const bold = part.match(/^\*\*([^*]+)\*\*$/);
      if (bold) return <strong key={key}>{bold[1]}</strong>;
      const citation = part.match(/^\[(\d+)\]$/);
      const num = citation ? parseInt(citation[1], 10) : 0;
      const source = citation ? sources?.[num - 1] : undefined;
      if (!source) return part.replace(/\*\*/g, '');
      return (
        <a
          key={key}
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          title={source.title}
          className="inline-flex items-center justify-center min-w-[1.4rem] h-5 px-1.5 mx-0.5 text-xs font-medium bg-primary text-primary-foreground rounded-full hover:bg-primary/80 transition-colors align-baseline no-underline"
        >
          {num}
        </a>
      );
    });

  return (
    <div className="p-5 sm:p-7 bg-card border border-border border-l-4 border-l-primary rounded-lg">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-4 h-4 text-primary" />
        <span className="text-sm font-medium text-primary uppercase tracking-wide">What Alex wrote about this</span>
      </div>
      <p className="text-foreground leading-relaxed mb-2">{renderSummaryWithCitations()}</p>
      <p className="text-xs text-muted-foreground mb-4">
        AI synthesis · Follow a numbered citation to read the original edition.
      </p>
      {sources && sources.length > 0 && (
        <div className="border-t border-primary/10 pt-3">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Read the source editions</p>
          <div className="grid sm:grid-cols-2 gap-2">
            {sources.map((source, i) => (
              <a
                key={i}
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-start gap-2 px-3 py-2 bg-background border border-border rounded-md text-xs sm:text-sm text-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all"
              >
                <span className="inline-flex items-center justify-center min-w-[1.4rem] h-5 px-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-full flex-shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span className="line-clamp-2 flex-1">{source.title}</span>
                <ExternalLink className="w-3.5 h-3.5 flex-shrink-0 mt-1 text-muted-foreground group-hover:text-primary" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
