import type { Request, Response } from 'express';
import { getPublicUploadUrl } from '../../shared/services/storage.service.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { propertiesService } from './properties.service.js';
import {
  LISTING_TYPES,
  PROPERTY_STATUSES,
  type CreatePropertyInput,
  type ListingType,
  type PropertySearchFilter,
  type PropertyStatus,
  type UpdatePropertyInput,
} from './properties.types.js';

function parseBudgetRange(budget?: string): { min?: number; max?: number } {
  if (!budget) return {};
  if (budget.endsWith('-plus')) {
    const min = Number(budget.replace('-plus', ''));
    return Number.isFinite(min) ? { min } : {};
  }
  const parts = budget.split('-');
  if (parts.length === 2) {
    const min = Number(parts[0]);
    const max = Number(parts[1]);
    return {
      ...(Number.isFinite(min) ? { min } : {}),
      ...(Number.isFinite(max) ? { max } : {}),
    };
  }
  return {};
}

function parseFilterFromQuery(req: Request): PropertySearchFilter {
  const q = req.query;
  const str = (key: string): string | undefined =>
    typeof q[key] === 'string' && q[key].trim().length > 0 ? q[key].trim() : undefined;
  const num = (key: string): number | undefined => {
    const raw = str(key);
    if (!raw) return undefined;
    const parsed = parseInt(raw, 10);
    return Number.isNaN(parsed) ? undefined : parsed;
  };

  const budgetRange = parseBudgetRange(str('budget'));
  const listingRaw = str('listing');
  const listing =
    listingRaw && (LISTING_TYPES as readonly string[]).includes(listingRaw)
      ? (listingRaw as ListingType)
      : undefined;
  const statusRaw = str('status');
  const status =
    statusRaw && (PROPERTY_STATUSES as readonly string[]).includes(statusRaw)
      ? (statusRaw as PropertyStatus)
      : undefined;
  const sortRaw = str('sort');
  const sort = sortRaw === 'price_asc' || sortRaw === 'price_desc' ? sortRaw : 'newest';

  return {
    q: str('q'),
    developer: str('developer'),
    location: str('location'),
    type: str('type'),
    category: str('category'),
    listing,
    minPrice: num('minPrice') ?? budgetRange.min,
    maxPrice: num('maxPrice') ?? budgetRange.max,
    bedrooms: num('bedrooms') ?? num('bhk'),
    bathrooms: num('bathrooms'),
    minArea: num('minArea'),
    maxArea: num('maxArea'),
    furnishing: str('furnishing'),
    possession: str('possession'),
    featured: str('featured') === 'true',
    luxury: str('luxury') === 'true',
    status,
    onlyDeleted: str('deleted') === 'true',
    includeDeleted: str('includeDeleted') === 'true',
    agentId: num('agentId'),
    sort,
    page: Math.max(1, num('page') ?? 1),
    limit: Math.min(100, Math.max(1, num('limit') ?? 9)),
  };
}

export const propertiesController = {
  async listPublic(req: Request, res: Response): Promise<void> {
    const filter = parseFilterFromQuery(req);
    const data = await propertiesService.listPublic(filter);
    sendSuccess(res, data);
  },

  async listAdmin(req: Request, res: Response): Promise<void> {
    const filter = parseFilterFromQuery(req);
    const data = await propertiesService.listAdmin(filter, req.user!);
    sendSuccess(res, data);
  },

  async getBySlug(req: Request, res: Response): Promise<void> {
    const slug = String(req.params.slug ?? '');
    const data = await propertiesService.getBySlug(slug);
    sendSuccess(res, data);
  },

  async getById(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const property = await propertiesService.getById(id);
    sendSuccess(res, property);
  },

  async create(req: Request, res: Response): Promise<void> {
    const created = await propertiesService.create(
      req.body as CreatePropertyInput,
      req.user!,
      req.ip,
    );
    sendSuccess(res, created, {
      statusCode: 201,
      message: 'Property created successfully',
    });
  },

  async update(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const updated = await propertiesService.update(
      id,
      req.body as UpdatePropertyInput,
      req.user!,
      req.ip,
    );
    sendSuccess(res, updated, { message: 'Property updated successfully' });
  },

  async updateStatus(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const { status } = req.body as { status: PropertyStatus };
    const updated = await propertiesService.updateStatus(id, status, req.user!, req.ip);
    sendSuccess(res, updated, { message: `Property marked as ${status}` });
  },

  async duplicate(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const duplicated = await propertiesService.duplicate(id, req.user!, req.ip);
    sendSuccess(res, duplicated, {
      statusCode: 201,
      message: 'Property duplicated as draft',
    });
  },

  async uploadMedia(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const mediaType = req.body?.mediaType === 'floor_plan' ? 'floor_plan' : 'image';

    const items = files.map((file, idx) => ({
      url: getPublicUploadUrl(file.filename),
      mediaType: mediaType as 'image' | 'floor_plan',
      altText: file.originalname,
      isFeatured: idx === 0 && req.body?.isFeatured === 'true',
    }));

    const updated = await propertiesService.addMedia(id, items);
    sendSuccess(res, updated, { statusCode: 201, message: 'Media uploaded successfully' });
  },

  async addMediaUrl(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const body = req.body as {
      url: string;
      mediaType: 'image' | 'floor_plan';
      altText?: string | null;
      isFeatured?: boolean;
    };
    const updated = await propertiesService.addMedia(id, [body]);
    sendSuccess(res, updated, { statusCode: 201, message: 'Media added successfully' });
  },

  async setFeaturedMedia(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const mediaId = Number(req.params.mediaId);
    const updated = await propertiesService.setFeaturedMedia(id, mediaId);
    sendSuccess(res, updated, { message: 'Featured image updated' });
  },

  async reorderMedia(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const { mediaIds } = req.body as { mediaIds: number[] };
    const updated = await propertiesService.reorderMedia(id, mediaIds);
    sendSuccess(res, updated, { message: 'Media order updated' });
  },

  async deleteMedia(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const mediaId = Number(req.params.mediaId);
    await propertiesService.deleteMedia(id, mediaId);
    sendSuccess(res, { id: mediaId }, { message: 'Media deleted' });
  },

  async remove(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const permanent = req.query.permanent === 'true';
    await propertiesService.remove(id, req.user!, permanent, req.ip);
    sendSuccess(res, { id }, { message: permanent ? 'Property permanently deleted' : 'Property moved to trash' });
  },

  async restore(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const restored = await propertiesService.restore(id, req.user!, req.ip);
    sendSuccess(res, restored, { message: 'Property restored as draft' });
  },
};
