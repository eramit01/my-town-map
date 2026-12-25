export type AnnouncementVariant = 'info' | 'success' | 'warning' | 'urgent' | 'promo';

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
