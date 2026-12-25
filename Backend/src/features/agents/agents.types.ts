import type { RowDataPacket } from 'mysql2/promise';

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
  propertiesCount: number;
  leadsCount: number;
  convertedCount: number;
  createdAt: string;
}

export interface AgentRow extends RowDataPacket {
  id: number;
  user_id: number | null;
  slug: string;
  name: string;
  title: string;
  bio: string | null;
  license_number: string | null;
  experience_years: number;
  languages_json: string | string[] | null;
  specialties_json: string | string[] | null;
  phone: string;
  whatsapp: string;
  email: string;
  photo_url: string | null;
  is_featured: number;
  is_active: number;
  properties_count?: number;
  leads_count?: number;
  converted_count?: number;
  created_at: Date | string;
}

export interface AgentInput {
  userId?: number | null;
  name: string;
  slug?: string;
  title: string;
  bio?: string | null;
  licenseNumber?: string | null;
  experienceYears: number;
  languages: string[];
  specialties: string[];
  phone: string;
  whatsapp: string;
  email: string;
  photoUrl?: string | null;
  isFeatured: boolean;
  isActive: boolean;
}
