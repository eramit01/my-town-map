export const ANNOUNCEMENT_VARIANTS = ['info', 'success', 'warning', 'urgent', 'promo'] as const;
export type AnnouncementVariant = (typeof ANNOUNCEMENT_VARIANTS)[number];

export interface Announcement {
  id: number;
  message: string;
  badge: string | null;
  linkUrl: string | null;
  linkLabel: string | null;
  variant: AnnouncementVariant;
  isActive: boolean;
  displayOrder: number;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AnnouncementPayload {
  message: string;
  badge?: string | null;
  linkUrl?: string | null;
  linkLabel?: string | null;
  variant: AnnouncementVariant;
  isActive: boolean;
  displayOrder: number;
  startsAt?: string | null;
  endsAt?: string | null;
}

export interface ReorderAnnouncementItem {
  id: number;
  displayOrder: number;
}
