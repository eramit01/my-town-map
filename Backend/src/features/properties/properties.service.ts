import type { RowDataPacket } from 'mysql2/promise';
import { dbPool } from '../../config/database.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordAuditLog } from '../../shared/services/audit.service.js';
import type { AuthenticatedUser } from '../../shared/types/express.js';
import { propertiesRepository } from './properties.repository.js';
import type {
  CreatePropertyInput,
  Property,
  PropertySearchFilter,
  PropertyStatus,
  UpdatePropertyInput,
} from './properties.types.js';

interface AgentIdRow extends RowDataPacket {
  id: number;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
}

async function resolveAgentIdForUser(userId: number): Promise<number | null> {
  const [rows] = await dbPool.query<AgentIdRow[]>(
    'SELECT id FROM agents WHERE user_id = ? LIMIT 1',
    [userId],
  );
  return rows[0]?.id ?? null;
}

export const propertiesService = {
  async listPublic(filter: PropertySearchFilter) {
    const { items, total } = await propertiesRepository.findMany({
      ...filter,
      publicOnly: true,
    });
    return {
      items,
      total,
      page: filter.page,
      limit: filter.limit,
      totalPages: Math.max(1, Math.ceil(total / filter.limit)),
    };
  },

  async listAdmin(filter: PropertySearchFilter, actor: AuthenticatedUser) {
    let scopedAgentId = filter.agentId;
    if (actor.role === 'agent') {
      const ownAgentId = await resolveAgentIdForUser(actor.id);
      if (!ownAgentId) {
        return { items: [], total: 0, page: filter.page, limit: filter.limit, totalPages: 1 };
      }
      scopedAgentId = ownAgentId;
    }

    const { items, total } = await propertiesRepository.findMany({
      ...filter,
      agentId: scopedAgentId,
      publicOnly: false,
    });
    return {
      items,
      total,
      page: filter.page,
      limit: filter.limit,
      totalPages: Math.max(1, Math.ceil(total / filter.limit)),
    };
  },

  async getBySlug(slug: string): Promise<{ property: Property; similar: Property[] }> {
    const property = await propertiesRepository.findBySlug(slug);
    if (!property || property.status === 'draft' || property.status === 'archived') {
      throw AppError.notFound('Property not found');
    }
    void propertiesRepository.incrementViews(property.id).catch(() => undefined);
    const similar = await propertiesRepository.findSimilar(property, 3);
    return { property, similar };
  },

  async getById(id: number): Promise<Property> {
    const property = await propertiesRepository.findById(id);
    if (!property) {
      throw AppError.notFound(`Property #${id} not found`);
    }
    return property;
  },

  async create(input: CreatePropertyInput, actor: AuthenticatedUser, ip?: string): Promise<Property> {
    let agentId = input.agentId ?? null;
    if (actor.role === 'agent') {
      agentId = await resolveAgentIdForUser(actor.id);
    }

    const baseSlug = input.slug?.trim() || slugify(`${input.title}-${input.location}`);
    const exists = await propertiesRepository.slugExists(baseSlug);
    const finalSlug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const created = await propertiesRepository.create({
      ...input,
      slug: finalSlug,
      agentId,
    });

    await recordAuditLog({
      actor,
      module: 'properties',
      action: 'create',
      entityType: 'property',
      entityId: created.id,
      summary: `Created property "${created.title}" (${created.status})`,
      ipAddress: ip,
    });

    return created;
  },

  async update(
    id: number,
    input: UpdatePropertyInput,
    actor: AuthenticatedUser,
    ip?: string,
  ): Promise<Property> {
    const existing = await this.getById(id);
    if (actor.role === 'agent') {
      const ownAgentId = await resolveAgentIdForUser(actor.id);
      if (!ownAgentId || existing.agentId !== ownAgentId) {
        throw AppError.forbidden('Agents can only edit properties assigned to them');
      }
    }

    const updated = await propertiesRepository.update(id, input);
    if (!updated) throw AppError.notFound(`Property #${id} not found`);

    await recordAuditLog({
      actor,
      module: 'properties',
      action: 'update',
      entityType: 'property',
      entityId: id,
      summary: `Updated property "${updated.title}"`,
      ipAddress: ip,
    });

    return updated;
  },

  async updateStatus(
    id: number,
    status: PropertyStatus,
    actor: AuthenticatedUser,
    ip?: string,
  ): Promise<Property> {
    const existing = await this.getById(id);
    if (actor.role === 'agent') {
      const ownAgentId = await resolveAgentIdForUser(actor.id);
      if (!ownAgentId || existing.agentId !== ownAgentId) {
        throw AppError.forbidden('Agents can only update status on assigned properties');
      }
    }
    const updated = await propertiesRepository.updateStatus(id, status);
    if (!updated) throw AppError.notFound(`Property #${id} not found`);

    await recordAuditLog({
      actor,
      module: 'properties',
      action: 'status_change',
      entityType: 'property',
      entityId: id,
      summary: `Changed "${updated.title}" status to ${status}`,
      ipAddress: ip,
    });

    return updated;
  },

  async duplicate(id: number, actor: AuthenticatedUser, ip?: string): Promise<Property> {
    const source = await this.getById(id);
    const copySlug = `${slugify(source.title)}-copy-${Date.now().toString().slice(-5)}`;

    const duplicated = await propertiesRepository.create({
      title: `${source.title} (Copy)`,
      slug: copySlug,
      projectName: source.projectName,
      developerName: source.developerName,
      reraNumber: source.reraNumber,
      listingType: source.listingType,
      propertyType: source.propertyType,
      category: source.category,
      price: source.price,
      priceOnRequest: source.priceOnRequest,
      maintenanceCharges: source.maintenanceCharges,
      bookingAmount: source.bookingAmount,
      isNegotiable: source.isNegotiable,
      location: source.location,
      country: source.country,
      state: source.state,
      city: source.city,
      sector: source.sector,
      address: source.address,
      postalCode: source.postalCode,
      latitude: source.latitude,
      longitude: source.longitude,
      bedrooms: source.bedrooms,
      bathrooms: source.bathrooms,
      balconies: source.balconies,
      carpetArea: source.carpetArea,
      builtupArea: source.builtupArea,
      superBuiltupArea: source.superBuiltupArea,
      areaUnit: source.areaUnit,
      floorNumber: source.floorNumber,
      totalFloors: source.totalFloors,
      furnishing: source.furnishing,
      parking: source.parking,
      facing: source.facing,
      possessionStatus: source.possessionStatus,
      possessionDate: source.possessionDate,
      description: source.description,
      amenities: source.amenities,
      highlights: source.highlights,
      nearbyFacilities: source.nearbyFacilities,
      videoUrl: source.videoUrl,
      brochureUrl: source.brochureUrl,
      virtualTourUrl: source.virtualTourUrl,
      status: 'draft',
      isFeatured: false,
      featuredOrder: 0,
      isLuxury: source.isLuxury,
      agentId: source.agentId,
      seoTitle: source.seoTitle,
      seoDescription: source.seoDescription,
      canonicalUrl: null,
      ogImage: source.ogImage,
      initialImages: source.images.map((m) => m.url),
      initialFloorPlans: source.floorPlans.map((m) => m.url),
    });

    await recordAuditLog({
      actor,
      module: 'properties',
      action: 'duplicate',
      entityType: 'property',
      entityId: duplicated.id,
      summary: `Duplicated property #${source.id} into draft "${duplicated.title}"`,
      ipAddress: ip,
    });

    return duplicated;
  },

  async addMedia(
    propertyId: number,
    items: { url: string; mediaType: 'image' | 'floor_plan'; altText?: string | null; isFeatured?: boolean }[],
  ): Promise<Property> {
    await this.getById(propertyId);
    const updated = await propertiesRepository.addMedia(propertyId, items);
    if (!updated) throw AppError.notFound(`Property #${propertyId} not found`);
    return updated;
  },

  async setFeaturedMedia(propertyId: number, mediaId: number): Promise<Property> {
    await this.getById(propertyId);
    const updated = await propertiesRepository.setFeaturedMedia(propertyId, mediaId);
    if (!updated) throw AppError.notFound(`Property #${propertyId} not found`);
    return updated;
  },

  async reorderMedia(propertyId: number, mediaIds: number[]): Promise<Property> {
    await this.getById(propertyId);
    const updated = await propertiesRepository.reorderMedia(propertyId, mediaIds);
    if (!updated) throw AppError.notFound(`Property #${propertyId} not found`);
    return updated;
  },

  async deleteMedia(propertyId: number, mediaId: number): Promise<void> {
    const removed = await propertiesRepository.deleteMedia(propertyId, mediaId);
    if (!removed) throw AppError.notFound('Media item not found');
  },

  async remove(id: number, actor: AuthenticatedUser, permanent = false, ip?: string): Promise<void> {
    const existing = await this.getById(id);
    const deleted = permanent
      ? await propertiesRepository.permanentRemove(id)
      : await propertiesRepository.softDelete(id);
    if (!deleted) throw AppError.notFound(`Property #${id} not found`);

    await recordAuditLog({
      actor,
      module: 'properties',
      action: permanent ? 'permanent_delete' : 'soft_delete',
      entityType: 'property',
      entityId: id,
      summary: `${permanent ? 'Permanently deleted' : 'Moved to trash'} property "${existing.title}"`,
      ipAddress: ip,
    });
  },

  async restore(id: number, actor: AuthenticatedUser, ip?: string): Promise<Property> {
    const restored = await propertiesRepository.restore(id);
    if (!restored) throw AppError.notFound(`Deleted property #${id} not found`);

    await recordAuditLog({
      actor,
      module: 'properties',
      action: 'restore',
      entityType: 'property',
      entityId: id,
      summary: `Restored property "${restored.title}" from trash`,
      ipAddress: ip,
    });

    return restored;
  },
};
