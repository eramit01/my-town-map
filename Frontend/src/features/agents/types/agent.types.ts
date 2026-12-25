export interface Agent {
  id: number;
  userId: number | null;
  slug: string;
  name: string;
  title: string;
  bio: string | null;
  licenseNumber: string | null;
  experienceYears: number;
  languages: string[];
  specialties: string[];
  phone: string;
  whatsapp: string;
  email: string;
  photoUrl: string | null;
  isFeatured: boolean;
  isActive: boolean;
  propertiesCount?: number;
  leadsCount?: number;
  convertedCount?: number;
}
