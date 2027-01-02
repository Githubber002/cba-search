/** Well-covered topics in the archive, offered on the homepage and when a search finds no good match. */
export const TOPIC_SUGGESTIONS = [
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
  { label: 'South Korea', icon: '🇰🇷' },
];

/** Homepage shortcuts; keep the no-match suggestions above unchanged. */
export const EXAMPLE_SEARCHES = [
  'Paying in India as a tourist',
  'Shops without staff in Seoul',
  'Coffee with a view in Bangkok',
  'AI shopping agents',
];

export const COUNTRY_SEARCHES = [
  { label: 'India', icon: '🇮🇳' },
  { label: 'China', icon: '🇨🇳' },
  { label: 'Japan', icon: '🇯🇵' },
  { label: 'South Korea', icon: '🇰🇷' },
  { label: 'Thailand', icon: '🇹🇭' },
  { label: 'Hong Kong', icon: '🇭🇰' },
  { label: 'Taiwan', icon: '🇹🇼' },
  { label: 'Vietnam', icon: '🇻🇳' },
  { label: 'Germany', icon: '🇩🇪' },
  { label: 'Netherlands', icon: '🇳🇱' },
].map(country => ({ ...country, query: `retail and e-commerce in ${country.label}` }));

export const HOMEPAGE_TOPICS = [
  { label: 'AI in retail', icon: '🤖' },
  { label: 'marketing engineering', icon: '🛠️' },
  { label: 'cross-border e-commerce', icon: '🌍' },
  { label: 'localization', icon: '🌐' },
  { label: 'social commerce', icon: '📱' },
  { label: 'payments and checkout', icon: '💳' },
  { label: 'store visits', icon: '🛍️' },
  { label: 'SEO and AI visibility', icon: '🔎' },
];
