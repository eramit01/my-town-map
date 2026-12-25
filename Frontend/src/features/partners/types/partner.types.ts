export interface PartnerItem {
  id: number;
  name: string;
  slug: string;
  developerQuery: string;
  logoUrl: string;
  rowGroup: 1 | 2;
  tagline?: string | null;
  isActive: boolean;
  displayOrder: number;
}
