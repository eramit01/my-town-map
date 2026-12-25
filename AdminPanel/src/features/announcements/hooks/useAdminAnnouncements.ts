'use client';

import { useCallback, useEffect, useState } from 'react';
import { announcementsAdminApi } from '../api/announcements.api';
import type { Announcement, AnnouncementPayload } from '../types/announcement.types';

interface UseAdminAnnouncementsResult {
  announcements: Announcement[];
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createAnnouncement: (payload: AnnouncementPayload) => Promise<Announcement>;
  updateAnnouncement: (id: number, payload: AnnouncementPayload) => Promise<Announcement>;
  toggleAnnouncement: (id: number, isActive: boolean) => Promise<void>;
  moveAnnouncement: (id: number, direction: 'up' | 'down') => Promise<void>;
  deleteAnnouncement: (id: number) => Promise<void>;
}

export function useAdminAnnouncements(): UseAdminAnnouncementsResult {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const items = await announcementsAdminApi.listAll(signal);
      setAnnouncements(items);
    } catch (err) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : 'Unable to load announcements');
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadAll(controller.signal);
    return () => controller.abort();
  }, [loadAll]);

  const refresh = useCallback(async () => {
    await loadAll();
  }, [loadAll]);

  const createAnnouncement = useCallback(async (payload: AnnouncementPayload) => {
    setIsSubmitting(true);
    try {
      const created = await announcementsAdminApi.create(payload);
      await loadAll();
      return created;
    } finally {
      setIsSubmitting(false);
    }
  }, [loadAll]);

  const updateAnnouncement = useCallback(
    async (id: number, payload: AnnouncementPayload) => {
      setIsSubmitting(true);
      try {
        const updated = await announcementsAdminApi.update(id, payload);
        await loadAll();
        return updated;
      } finally {
        setIsSubmitting(false);
      }
    },
    [loadAll],
  );

  const toggleAnnouncement = useCallback(async (id: number, isActive: boolean) => {
    const updated = await announcementsAdminApi.toggleActive(id, isActive);
    setAnnouncements((prev) => prev.map((item) => (item.id === id ? updated : item)));
  }, []);

  const moveAnnouncement = useCallback(
    async (id: number, direction: 'up' | 'down') => {
      const index = announcements.findIndex((item) => item.id === id);
      if (index === -1) return;

      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= announcements.length) return;

      const reordered = [...announcements];
      const moved = reordered[index];
      const swapped = reordered[targetIndex];
      if (!moved || !swapped) return;

      reordered[index] = swapped;
      reordered[targetIndex] = moved;

      const payload = reordered.map((item, idx) => ({
        id: item.id,
        displayOrder: idx,
      }));

      setAnnouncements(reordered.map((item, idx) => ({ ...item, displayOrder: idx })));
      const updated = await announcementsAdminApi.reorder(payload);
      setAnnouncements(updated);
    },
    [announcements],
  );

  const deleteAnnouncement = useCallback(async (id: number) => {
    await announcementsAdminApi.remove(id);
    setAnnouncements((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return {
    announcements,
    isLoading,
    isSubmitting,
    error,
    refresh,
    createAnnouncement,
    updateAnnouncement,
    toggleAnnouncement,
    moveAnnouncement,
    deleteAnnouncement,
  };
}
