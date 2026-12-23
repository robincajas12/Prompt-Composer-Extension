import { Suggestion } from './types';

export function rankSuggestions(
  items: Suggestion[],
  prefix: string,
  favorites: string[],
  usage: Record<string, number>
): Suggestion[] {
  const lowerPrefix = prefix.toLowerCase();
  return items.map((item) => {
    const name = item.name.toLowerCase();
    const matchScore = !lowerPrefix ? 100
      : name.startsWith(lowerPrefix) ? 300 - name.length
      : name.includes(lowerPrefix) ? 200 - name.indexOf(lowerPrefix)
      : -1;
    const favoriteBoost = favorites.includes(item.name) ? 500 : 0;
    const usageBoost = Math.min(usage[item.name] || 0, 50) * 2;
    return { item, score: matchScore < 0 ? -1 : matchScore + favoriteBoost + usageBoost };
  }).filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item)
    .slice(0, 12);
}
