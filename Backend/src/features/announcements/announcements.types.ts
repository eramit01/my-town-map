import type { RowDataPacket } from 'mysql2/promise';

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

export interface AnnouncementRow extends RowDataPacket {
  id: number;
  message: string;
  badge: string | null;
  link_url: string | null;
  link_label: string | null;
  variant: AnnouncementVariant;
  is_active: number;
  display_order: number;
  starts_at: Date | string | null;
  ends_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface CreateAnnouncementInput {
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

export interface UpdateAnnouncementInput {
  message?: string;
  badge?: string | null;
  linkUrl?: string | null;
  linkLabel?: string | null;
  variant?: AnnouncementVariant;
  isActive?: boolean;
  displayOrder?: number;
  startsAt?: string | null;
  endsAt?: string | null;
}

export interface ReorderAnnouncementItem {
  id: number;
  displayOrder: number;
}
