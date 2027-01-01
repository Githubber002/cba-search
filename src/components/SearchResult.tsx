import { Calendar, ExternalLink, Hash } from 'lucide-react';
import { format } from 'date-fns';
import { buildExcerpt, queryPattern } from '../../supabase/functions/_shared/search-text';

export interface MatchedSection {
  id: string;
  heading: string;
  content: string;
}

interface SearchResultProps {
  title: string;
  url: string;
  publishedDate?: string;
  sections: MatchedSection[];
  images?: string[];
  searchQuery?: string;
}

const renderHighlighted = (text: string, query: string) => {
  const pattern = queryPattern(query);
  if (!pattern) return text;
  const parts = text.split(pattern);
  return parts.map((part, index) => index % 2 === 1 ? (
    <mark key={index} className="bg-accent/20 text-foreground font-semibold rounded px-0.5">{part}</mark>
  ) : <span key={index}>{part}</span>);
};

export const SearchResult = ({ title, url, publishedDate, sections, images, searchQuery = '' }: SearchResultProps) => {
  return (
    <article className="group relative py-7 sm:py-8 bg-transparent border-b border-border transition-colors">
      <a href={url} target="_blank" rel="noopener noreferrer" className="block">
        <h3 className="font-display text-xl sm:text-2xl text-foreground group-hover:text-primary transition-colors leading-snug">
          {title}
        </h3>
      </a>
      {publishedDate && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="w-3.5 h-3.5" />
          {format(new Date(publishedDate), 'MMM d, yyyy')}
        </p>
      )}

      {/* The sections of this issue that match the search, best first */}
      <ul className="mt-4 space-y-4">
        {sections.map((section) => {
          const excerpt = buildExcerpt(section.content, searchQuery).text;
          return (
            <li key={section.id}>
              <p className="flex items-start gap-2 text-sm sm:text-base font-medium text-primary leading-snug">
                <Hash className="w-3.5 h-3.5 mt-1 flex-shrink-0" />
                <span>{renderHighlighted(section.heading, searchQuery)}</span>
              </p>
              {excerpt && (
                <p className="mt-1.5 ml-[1.375rem] text-sm sm:text-base text-muted-foreground leading-relaxed line-clamp-3">
                  {renderHighlighted(excerpt, searchQuery)}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {images && images.length > 0 && (
        <div className="mt-4 flex gap-2 sm:gap-3 overflow-hidden">
          {images.slice(0, 3).map((img, index) => (
            <div key={index} className="relative w-12 h-12 sm:w-14 sm:h-14 overflow-hidden bg-muted rounded-lg flex-shrink-0">
              <img
                src={img}
                alt=""
                className="w-full h-full object-cover"
                loading="lazy"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-muted-foreground">
        <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-primary hover:underline">
          <ExternalLink className="w-4 h-4" />
          Read edition
        </a>
      </div>
    </article>
  );
};
