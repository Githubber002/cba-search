/** Curated homepage starters. Edit this list to change which issues can appear. */
export const FEATURED_ISSUE_SLUGS = [
  'global-digital-marketing-and-retail-052',
  'global-digital-marketing-and-retail-ed166',
  'global-digital-marketing-and-retail-ed165',
  'global-digital-marketing-and-retail-ed162',
  'global-digital-marketing-and-retail-ed156',
  'global-digital-marketing-and-retail-ed155',
  'global-digital-marketing-and-retail-ed143',
  'global-digital-marketing-and-retail-ed133',
  'global-digital-marketing-and-retail-ed115',
  'global-digital-marketing-and-retail-ed100',
  'global-digital-marketing-and-retail-ed97',
];

export function pickRandomItems<T>(items: T[], count: number, random: () => number = Math.random): T[] {
  const remaining = [...items];
  const picked: T[] = [];

  while (picked.length < count && remaining.length > 0) {
    const index = Math.floor(random() * remaining.length);
    picked.push(remaining.splice(index, 1)[0]);
  }

  return picked;
}
