import { AppError } from '../../shared/errors/AppError.js';
import { announcementsRepository } from './announcements.repository.js';
import type {
  Announcement,
  CreateAnnouncementInput,
  ReorderAnnouncementItem,
  UpdateAnnouncementInput,
} from './announcements.types.js';

export const announcementsService = {
  async listActive(): Promise<Announcement[]> {
    return announcementsRepository.findActive();
  },

  async listAll(): Promise<Announcement[]> {
    return announcementsRepository.findAll();
  },

  async getById(id: number): Promise<Announcement> {
    const announcement = await announcementsRepository.findById(id);
    if (!announcement) {
      throw AppError.notFound(`Announcement #${id} not found`);
    }
    return announcement;
  },

  async create(input: CreateAnnouncementInput): Promise<Announcement> {
    return announcementsRepository.create(input);
  },

  async update(id: number, input: UpdateAnnouncementInput): Promise<Announcement> {
    const updated = await announcementsRepository.update(id, input);
    if (!updated) {
      throw AppError.notFound(`Announcement #${id} not found`);
    }
    return updated;
  },

  async toggleActive(id: number, isActive: boolean): Promise<Announcement> {
    const updated = await announcementsRepository.toggleActive(id, isActive);
    if (!updated) {
      throw AppError.notFound(`Announcement #${id} not found`);
    }
    return updated;
  },

  async reorder(items: ReorderAnnouncementItem[]): Promise<Announcement[]> {
    return announcementsRepository.reorder(items);
  },

  async remove(id: number): Promise<void> {
    const deleted = await announcementsRepository.remove(id);
    if (!deleted) {
      throw AppError.notFound(`Announcement #${id} not found`);
    }
  },
};
