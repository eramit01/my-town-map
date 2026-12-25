'use client';

import { useCallback, useEffect, useState } from 'react';
import { announcementsApi } from '../api/announcements.api';
import type { Announcement } from '../types/announcement.types';

interface UseAnnouncementsResult {
  announcements: Announcement[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const POLL_INTERVAL_MS = 30_000;

const FALLBACK_ANNOUNCEMENTS: Announcement[] = [
  {
    id: -1,
    message: 'Private Preview: New Sea-Facing Residences at Bandra West & Worli — Schedule a Viewing.',
    badge: 'NEW LAUNCH',
    linkUrl: '/properties?luxury=true',
    linkLabel: 'Explore',
    variant: 'info',
    isActive: true,
    displayOrder: 0,
    startsAt: null,
    endsAt: null,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: -2,
    message: '100% RERA & Title Verified Homes, Villas & Commercial Spaces Across Mumbai & Navi Mumbai.',
    badge: 'VERIFIED',
    linkUrl: '/properties',
    linkLabel: 'Browse All',
    variant: 'info',
    isActive: true,
    displayOrder: 1,
    startsAt: null,
    endsAt: null,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: -3,
    message: 'Book a Complimentary Private Site Visit with Our Senior Real Estate Advisors.',
    badge: 'ADVISORY',
    linkUrl: '/contact#schedule-visit',
    linkLabel: 'Book Visit',
    variant: 'info',
    isActive: true,
    displayOrder: 2,
    startsAt: null,
    endsAt: null,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
];

export function useAnnouncements(): UseAnnouncementsResult {
  const [announcements, setAnnouncements] = useState<Announcement[]>(FALLBACK_ANNOUNCEMENTS);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnnouncements = useCallback(async (signal?: AbortSignal, silent = false) => {
    if (!silent) {
      setIsLoading(true);
    }
    try {
      const items = await announcementsApi.getActive(signal);
      setAnnouncements(items);
      setError(null);
    } catch (err) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : 'Failed to load announcements');
      // Keep fallback announcements visible when backend/DB is temporarily offline
    } finally {
      if (!signal?.aborted && !silent) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadAnnouncements(controller.signal, true);

    const intervalId = window.setInterval(() => {
      void loadAnnouncements(undefined, true);
    }, POLL_INTERVAL_MS);

    return () => {
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [loadAnnouncements]);

  const refresh = useCallback(async () => {
    await loadAnnouncements(undefined, false);
  }, [loadAnnouncements]);

  return { announcements, isLoading, error, refresh };
}
