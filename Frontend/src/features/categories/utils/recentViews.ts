import type { RecentlyViewedProperty } from '../types/category.types';

const RECENT_VIEWS_KEY = 'mtm_recent_viewed_properties';
const MAX_RECENT_VIEWS = 5;

export function getRecentViewedProperties(): RecentlyViewedProperty[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_VIEWS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentlyViewedProperty[]).slice(0, MAX_RECENT_VIEWS) : [];
  } catch {
    return [];
  }
}

export function recordRecentViewedProperty(item: Omit<RecentlyViewedProperty, 'viewedAt'>): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getRecentViewedProperties().filter((entry) => entry.slug !== item.slug);
    const updated: RecentlyViewedProperty[] = [
      { ...item, viewedAt: new Date().toISOString() },
      ...existing,
    ].slice(0, MAX_RECENT_VIEWS);
    window.localStorage.setItem(RECENT_VIEWS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage write errors
  }
}
