import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { dbPool } from '../../config/database.js';
import type {
  CreatePropertyInput,
  NearbyFacility,
  Property,
  PropertyMediaItem,
  PropertyMediaRow,
  PropertyRow,
  PropertySearchFilter,
  PropertyStatus,
  UpdatePropertyInput,
} from './properties.types.js';

interface CountRow extends RowDataPacket {
  total: number;
}

function parseJson<T>(raw: string | T | null | undefined, fallback: T): T {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function toIso(val: Date | string): string {
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function toNullableIso(val: Date | string | null | undefined): string | null {
  if (!val) return null;
  return toIso(val);
}

function mapMedia(row: PropertyMediaRow): PropertyMediaItem {
  return {
    id: row.id,
    mediaType: row.media_type,
    url: row.url,
    altText: row.alt_text,
    isFeatured: Boolean(row.is_featured),
    displayOrder: row.display_order,
  };
}

function hydrateProperty(row: PropertyRow, media: PropertyMediaItem[]): Property {
  const images = media.filter((m) => m.mediaType === 'image');
  const floorPlans = media.filter((m) => m.mediaType === 'floor_plan');
  const featured = images.find((m) => m.isFeatured) ?? images[0];

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    projectName: row.project_name ?? null,
    developerName: row.developer_name ?? null,
    reraNumber: row.rera_number ?? null,
    listingType: row.listing_type,
    propertyType: row.property_type,
    category: row.category,
    price: Number(row.price),
    priceOnRequest: Boolean(row.price_on_request),
    maintenanceCharges: row.maintenance_charges ?? null,
    bookingAmount: row.booking_amount !== null && row.booking_amount !== undefined ? Number(row.booking_amount) : null,
    isNegotiable: row.is_negotiable !== undefined ? Boolean(row.is_negotiable) : true,
    location: row.location,
    country: row.country ?? 'India',
    state: row.state ?? 'Maharashtra',
    city: row.city,
    sector: row.sector ?? null,
    address: row.address,
    postalCode: row.postal_code ?? null,
    latitude: row.latitude !== null ? Number(row.latitude) : null,
    longitude: row.longitude !== null ? Number(row.longitude) : null,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    balconies: row.balconies ?? 1,
    carpetArea: row.carpet_area,
    builtupArea: row.builtup_area,
    superBuiltupArea: row.super_builtup_area ?? null,
    areaUnit: row.area_unit,
    floorNumber: row.floor_number ?? null,
    totalFloors: row.total_floors ?? null,
    furnishing: row.furnishing,
    parking: row.parking,
    facing: row.facing ?? null,
    possessionStatus: row.possession_status,
    possessionDate: row.possession_date ?? null,
    description: row.description,
    amenities: parseJson<string[]>(row.amenities_json, []),
    highlights: parseJson<string[]>(row.highlights_json, []),
    nearbyFacilities: parseJson<NearbyFacility[]>(row.nearby_json, []),
    videoUrl: row.video_url,
    brochureUrl: row.brochure_url ?? null,
    virtualTourUrl: row.virtual_tour_url ?? null,
    status: row.status,
    isFeatured: Boolean(row.is_featured),
    featuredOrder: row.featured_order ?? 0,
    isLuxury: Boolean(row.is_luxury),
    agentId: row.agent_id,
    agent:
      row.agent_id && row.agent_name
        ? {
            id: row.agent_id,
            slug: row.agent_slug ?? String(row.agent_id),
            name: row.agent_name,
            title: row.agent_title ?? 'Real Estate Advisor',
            phone: row.agent_phone ?? '',
            whatsapp: row.agent_whatsapp ?? '',
            email: row.agent_email ?? '',
            photoUrl: row.agent_photo_url ?? null,
          }
        : null,
    images,
    floorPlans,
    featuredImage: featured?.url ?? '/images/hero-real-estate.jpg',
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    canonicalUrl: row.canonical_url ?? null,
    ogImage: row.og_image ?? null,
    viewsCount: row.views_count,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
    deletedAt: toNullableIso(row.deleted_at),
  };
}

const PROPERTY_SELECT = `
  SELECT p.*,
         a.slug AS agent_slug,
         a.name AS agent_name,
         a.title AS agent_title,
         a.phone AS agent_phone,
         a.whatsapp AS agent_whatsapp,
         a.email AS agent_email,
         a.photo_url AS agent_photo_url
  FROM properties p
  LEFT JOIN agents a ON a.id = p.agent_id
`;

async function attachMediaToRows(rows: PropertyRow[]): Promise<Property[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(', ');
  const [mediaRows] = await dbPool.query<PropertyMediaRow[]>(
    `SELECT id, property_id, media_type, url, alt_text, is_featured, display_order
     FROM property_media
     WHERE property_id IN (${placeholders})
     ORDER BY is_featured DESC, display_order ASC, id ASC`,
    ids,
  );

  const byProperty = new Map<number, PropertyMediaItem[]>();
  for (const row of mediaRows) {
    const list = byProperty.get(row.property_id) ?? [];
    list.push(mapMedia(row));
    byProperty.set(row.property_id, list);
  }

  return rows.map((row) => hydrateProperty(row, byProperty.get(row.id) ?? []));
}

export const propertiesRepository = {
  async findMany(filter: PropertySearchFilter): Promise<{ items: Property[]; total: number }> {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (filter.publicOnly) {
      conditions.push("p.status = 'active'");
      conditions.push('p.deleted_at IS NULL');
    } else {
      if (filter.onlyDeleted) {
        conditions.push('p.deleted_at IS NOT NULL');
      } else if (!filter.includeDeleted) {
        conditions.push('p.deleted_at IS NULL');
      }
      if (filter.status) {
        conditions.push('p.status = ?');
        params.push(filter.status);
      }
    }

    if (filter.agentId !== undefined) {
      conditions.push('p.agent_id = ?');
      params.push(filter.agentId);
    }
    if (filter.listing) {
      conditions.push('p.listing_type = ?');
      params.push(filter.listing);
    }
    if (filter.location) {
      conditions.push('(p.location LIKE ? OR p.city LIKE ? OR p.address LIKE ? OR p.sector LIKE ?)');
      const loc = `%${filter.location}%`;
      params.push(loc, loc, loc, loc);
    }
    if (filter.type) {
      conditions.push('p.property_type = ?');
      params.push(filter.type);
    }
    if (filter.category) {
      conditions.push('p.category = ?');
      params.push(filter.category);
    }
    if (filter.minPrice !== undefined) {
      conditions.push('p.price >= ?');
      params.push(filter.minPrice);
    }
    if (filter.maxPrice !== undefined) {
      conditions.push('p.price <= ?');
      params.push(filter.maxPrice);
    }
    if (filter.bedrooms !== undefined) {
      conditions.push('p.bedrooms >= ?');
      params.push(filter.bedrooms);
    }
    if (filter.bathrooms !== undefined) {
      conditions.push('p.bathrooms >= ?');
      params.push(filter.bathrooms);
    }
    if (filter.minArea !== undefined) {
      conditions.push('p.carpet_area >= ?');
      params.push(filter.minArea);
    }
    if (filter.maxArea !== undefined) {
      conditions.push('p.carpet_area <= ?');
      params.push(filter.maxArea);
    }
    if (filter.furnishing) {
      conditions.push('p.furnishing = ?');
      params.push(filter.furnishing);
    }
    if (filter.possession) {
      conditions.push('p.possession_status = ?');
      params.push(filter.possession);
    }
    if (filter.featured) {
      conditions.push('p.is_featured = 1');
    }
    if (filter.luxury) {
      conditions.push('p.is_luxury = 1');
    }
    if (filter.developer) {
      const dev = `%${filter.developer}%`;
      conditions.push('(p.developer_name LIKE ? OR p.project_name LIKE ? OR p.title LIKE ?)');
      params.push(dev, dev, dev);
    }
    if (filter.q) {
      const term = `%${filter.q}%`;
      conditions.push(
        '(p.title LIKE ? OR p.project_name LIKE ? OR p.developer_name LIKE ? OR p.location LIKE ? OR p.city LIKE ? OR p.address LIKE ? OR p.property_type LIKE ?)',
      );
      params.push(term, term, term, term, term, term, term);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderBy =
      filter.sort === 'price_asc'
        ? 'ORDER BY p.price ASC, p.id DESC'
        : filter.sort === 'price_desc'
          ? 'ORDER BY p.price DESC, p.id DESC'
          : filter.featured
            ? 'ORDER BY p.featured_order ASC, p.created_at DESC, p.id DESC'
            : 'ORDER BY p.created_at DESC, p.id DESC';

    const offset = (filter.page - 1) * filter.limit;

    const [countRows] = await dbPool.query<CountRow[]>(
      `SELECT COUNT(*) AS total FROM properties p ${where}`,
      params,
    );
    const total = Number(countRows[0]?.total ?? 0);

    const [rows] = await dbPool.query<PropertyRow[]>(
      `${PROPERTY_SELECT} ${where} ${orderBy} LIMIT ? OFFSET ?`,
      [...params, filter.limit, offset],
    );

    const items = await attachMediaToRows(rows);
    return { items, total };
  },

  async findById(id: number): Promise<Property | null> {
    const [rows] = await dbPool.query<PropertyRow[]>(`${PROPERTY_SELECT} WHERE p.id = ? LIMIT 1`, [
      id,
    ]);
    if (rows.length === 0) return null;
    const hydrated = await attachMediaToRows(rows);
    return hydrated[0] ?? null;
  },

  async findBySlug(slug: string): Promise<Property | null> {
    const [rows] = await dbPool.query<PropertyRow[]>(
      `${PROPERTY_SELECT} WHERE p.slug = ? AND p.deleted_at IS NULL LIMIT 1`,
      [slug],
    );
    if (rows.length === 0) return null;
    const hydrated = await attachMediaToRows(rows);
    return hydrated[0] ?? null;
  },

  async slugExists(slug: string): Promise<boolean> {
    const [rows] = await dbPool.query<CountRow[]>(
      'SELECT COUNT(*) AS total FROM properties WHERE slug = ?',
      [slug],
    );
    return Number(rows[0]?.total ?? 0) > 0;
  },

  async findSimilar(property: Property, limit = 3): Promise<Property[]> {
    const [rows] = await dbPool.query<PropertyRow[]>(
      `${PROPERTY_SELECT}
       WHERE p.status = 'active' AND p.deleted_at IS NULL AND p.id <> ?
       ORDER BY (p.location = ?) DESC, (p.property_type = ?) DESC, p.is_featured DESC, p.created_at DESC
       LIMIT ?`,
      [property.id, property.location, property.propertyType, limit],
    );
    return attachMediaToRows(rows);
  },

  async incrementViews(id: number): Promise<void> {
    await dbPool.execute('UPDATE properties SET views_count = views_count + 1 WHERE id = ?', [id]);
  },

  async create(input: CreatePropertyInput & { slug: string }): Promise<Property> {
    const connection = await dbPool.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute<ResultSetHeader>(
        `INSERT INTO properties (
          slug, title, project_name, developer_name, rera_number,
          listing_type, property_type, category,
          price, price_on_request, maintenance_charges, booking_amount, is_negotiable,
          location, country, state, city, sector, address, postal_code, latitude, longitude,
          bedrooms, bathrooms, balconies, carpet_area, builtup_area, super_builtup_area, area_unit,
          floor_number, total_floors, furnishing, parking, facing,
          possession_status, possession_date, description,
          amenities_json, highlights_json, nearby_json,
          video_url, brochure_url, virtual_tour_url,
          status, is_featured, featured_order, is_luxury, agent_id,
          seo_title, seo_description, canonical_url, og_image
        ) VALUES (
          ?, ?, ?, ?, ?,
          ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?,
          ?, ?, ?,
          ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?
        )`,
        [
          input.slug,
          input.title,
          input.projectName ?? null,
          input.developerName ?? null,
          input.reraNumber ?? null,
          input.listingType,
          input.propertyType,
          input.category,
          input.price,
          input.priceOnRequest ? 1 : 0,
          input.maintenanceCharges ?? null,
          input.bookingAmount ?? null,
          input.isNegotiable === false ? 0 : 1,
          input.location,
          input.country ?? 'India',
          input.state ?? 'Maharashtra',
          input.city,
          input.sector ?? null,
          input.address,
          input.postalCode ?? null,
          input.latitude ?? null,
          input.longitude ?? null,
          input.bedrooms,
          input.bathrooms,
          input.balconies ?? 1,
          input.carpetArea,
          input.builtupArea ?? null,
          input.superBuiltupArea ?? null,
          input.areaUnit,
          input.floorNumber ?? null,
          input.totalFloors ?? null,
          input.furnishing,
          input.parking,
          input.facing ?? null,
          input.possessionStatus,
          input.possessionDate ?? null,
          input.description,
          JSON.stringify(input.amenities),
          JSON.stringify(input.highlights ?? []),
          JSON.stringify(input.nearbyFacilities),
          input.videoUrl ?? null,
          input.brochureUrl ?? null,
          input.virtualTourUrl ?? null,
          input.status,
          input.isFeatured ? 1 : 0,
          input.featuredOrder ?? 0,
          input.isLuxury ? 1 : 0,
          input.agentId ?? null,
          input.seoTitle ?? null,
          input.seoDescription ?? null,
          input.canonicalUrl ?? null,
          input.ogImage ?? null,
        ],
      );

      const propertyId = result.insertId;

      if (input.initialImages && input.initialImages.length > 0) {
        for (let i = 0; i < input.initialImages.length; i += 1) {
          const url = input.initialImages[i];
          if (!url) continue;
          await connection.execute(
            `INSERT INTO property_media (property_id, media_type, url, alt_text, is_featured, display_order)
             VALUES (?, 'image', ?, ?, ?, ?)`,
            [propertyId, url, input.title, i === 0 ? 1 : 0, i],
          );
        }
      }

      if (input.initialFloorPlans && input.initialFloorPlans.length > 0) {
        for (let i = 0; i < input.initialFloorPlans.length; i += 1) {
          const url = input.initialFloorPlans[i];
          if (!url) continue;
          await connection.execute(
            `INSERT INTO property_media (property_id, media_type, url, alt_text, is_featured, display_order)
             VALUES (?, 'floor_plan', ?, ?, 0, ?)`,
            [propertyId, url, `${input.title} floor plan`, i],
          );
        }
      }

      await connection.commit();
      const created = await this.findById(propertyId);
      if (!created) throw new Error('Failed to load created property');
      return created;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  },

  async update(id: number, input: UpdatePropertyInput): Promise<Property | null> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];

    const map: [keyof UpdatePropertyInput, string, (val: unknown) => string | number | null][] = [
      ['slug', 'slug', (v) => String(v)],
      ['title', 'title', (v) => String(v)],
      ['projectName', 'project_name', (v) => (v === null ? null : String(v))],
      ['developerName', 'developer_name', (v) => (v === null ? null : String(v))],
      ['reraNumber', 'rera_number', (v) => (v === null ? null : String(v))],
      ['listingType', 'listing_type', (v) => String(v)],
      ['propertyType', 'property_type', (v) => String(v)],
      ['category', 'category', (v) => String(v)],
      ['price', 'price', (v) => Number(v)],
      ['priceOnRequest', 'price_on_request', (v) => (v ? 1 : 0)],
      ['maintenanceCharges', 'maintenance_charges', (v) => (v === null ? null : Number(v))],
      ['bookingAmount', 'booking_amount', (v) => (v === null ? null : Number(v))],
      ['isNegotiable', 'is_negotiable', (v) => (v ? 1 : 0)],
      ['location', 'location', (v) => String(v)],
      ['country', 'country', (v) => String(v)],
      ['state', 'state', (v) => String(v)],
      ['city', 'city', (v) => String(v)],
      ['sector', 'sector', (v) => (v === null ? null : String(v))],
      ['address', 'address', (v) => String(v)],
      ['postalCode', 'postal_code', (v) => (v === null ? null : String(v))],
      ['latitude', 'latitude', (v) => (v === null ? null : Number(v))],
      ['longitude', 'longitude', (v) => (v === null ? null : Number(v))],
      ['bedrooms', 'bedrooms', (v) => Number(v)],
      ['bathrooms', 'bathrooms', (v) => Number(v)],
      ['balconies', 'balconies', (v) => Number(v)],
      ['carpetArea', 'carpet_area', (v) => Number(v)],
      ['builtupArea', 'builtup_area', (v) => (v === null ? null : Number(v))],
      ['superBuiltupArea', 'super_builtup_area', (v) => (v === null ? null : Number(v))],
      ['areaUnit', 'area_unit', (v) => String(v)],
      ['floorNumber', 'floor_number', (v) => (v === null ? null : String(v))],
      ['totalFloors', 'total_floors', (v) => (v === null ? null : Number(v))],
      ['furnishing', 'furnishing', (v) => String(v)],
      ['parking', 'parking', (v) => Number(v)],
      ['facing', 'facing', (v) => (v === null ? null : String(v))],
      ['possessionStatus', 'possession_status', (v) => String(v)],
      ['possessionDate', 'possession_date', (v) => (v === null ? null : String(v))],
      ['description', 'description', (v) => String(v)],
      ['amenities', 'amenities_json', (v) => JSON.stringify(v)],
      ['highlights', 'highlights_json', (v) => JSON.stringify(v)],
      ['nearbyFacilities', 'nearby_json', (v) => JSON.stringify(v)],
      ['videoUrl', 'video_url', (v) => (v === null ? null : String(v))],
      ['brochureUrl', 'brochure_url', (v) => (v === null ? null : String(v))],
      ['virtualTourUrl', 'virtual_tour_url', (v) => (v === null ? null : String(v))],
      ['status', 'status', (v) => String(v)],
      ['isFeatured', 'is_featured', (v) => (v ? 1 : 0)],
      ['featuredOrder', 'featured_order', (v) => Number(v)],
      ['isLuxury', 'is_luxury', (v) => (v ? 1 : 0)],
      ['agentId', 'agent_id', (v) => (v === null ? null : Number(v))],
      ['seoTitle', 'seo_title', (v) => (v === null ? null : String(v))],
      ['seoDescription', 'seo_description', (v) => (v === null ? null : String(v))],
      ['canonicalUrl', 'canonical_url', (v) => (v === null ? null : String(v))],
      ['ogImage', 'og_image', (v) => (v === null ? null : String(v))],
    ];

    for (const [key, col, transform] of map) {
      if (input[key] !== undefined) {
        fields.push(`${col} = ?`);
        values.push(transform(input[key]));
      }
    }

    if (fields.length > 0) {
      values.push(id);
      const [res] = await dbPool.execute<ResultSetHeader>(
        `UPDATE properties SET ${fields.join(', ')} WHERE id = ?`,
        values,
      );
      if (res.affectedRows === 0) return null;
    }

    return this.findById(id);
  },

  async updateStatus(id: number, status: PropertyStatus): Promise<Property | null> {
    const [res] = await dbPool.execute<ResultSetHeader>(
      'UPDATE properties SET status = ? WHERE id = ? AND deleted_at IS NULL',
      [status, id],
    );
    if (res.affectedRows === 0) return null;
    return this.findById(id);
  },

  async addMedia(
    propertyId: number,
    items: { url: string; mediaType: 'image' | 'floor_plan'; altText?: string | null; isFeatured?: boolean }[],
  ): Promise<Property | null> {
    for (const item of items) {
      if (item.isFeatured && item.mediaType === 'image') {
        await dbPool.execute(
          "UPDATE property_media SET is_featured = 0 WHERE property_id = ? AND media_type = 'image'",
          [propertyId],
        );
      }
      await dbPool.execute(
        `INSERT INTO property_media (property_id, media_type, url, alt_text, is_featured, display_order)
         VALUES (?, ?, ?, ?, ?, 0)`,
        [propertyId, item.mediaType, item.url, item.altText ?? null, item.isFeatured ? 1 : 0],
      );
    }
    return this.findById(propertyId);
  },

  async setFeaturedMedia(propertyId: number, mediaId: number): Promise<Property | null> {
    await dbPool.execute(
      "UPDATE property_media SET is_featured = 0 WHERE property_id = ? AND media_type = 'image'",
      [propertyId],
    );
    await dbPool.execute(
      "UPDATE property_media SET is_featured = 1 WHERE id = ? AND property_id = ? AND media_type = 'image'",
      [mediaId, propertyId],
    );
    return this.findById(propertyId);
  },

  async reorderMedia(propertyId: number, mediaIds: number[]): Promise<Property | null> {
    const connection = await dbPool.getConnection();
    try {
      await connection.beginTransaction();
      for (let i = 0; i < mediaIds.length; i += 1) {
        const mediaId = mediaIds[i];
        if (!mediaId) continue;
        await connection.execute(
          'UPDATE property_media SET display_order = ? WHERE id = ? AND property_id = ?',
          [i, mediaId, propertyId],
        );
      }
      await connection.commit();
      return this.findById(propertyId);
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  },

  async deleteMedia(propertyId: number, mediaId: number): Promise<boolean> {
    const [res] = await dbPool.execute<ResultSetHeader>(
      'DELETE FROM property_media WHERE id = ? AND property_id = ?',
      [mediaId, propertyId],
    );
    return res.affectedRows > 0;
  },

  async softDelete(id: number): Promise<boolean> {
    const [res] = await dbPool.execute<ResultSetHeader>(
      'UPDATE properties SET deleted_at = NOW(), status = CASE WHEN status = "active" THEN "archived" ELSE status END WHERE id = ? AND deleted_at IS NULL',
      [id],
    );
    return res.affectedRows > 0;
  },

  async restore(id: number): Promise<Property | null> {
    const [res] = await dbPool.execute<ResultSetHeader>(
      'UPDATE properties SET deleted_at = NULL, status = "draft" WHERE id = ? AND deleted_at IS NOT NULL',
      [id],
    );
    if (res.affectedRows === 0) return null;
    return this.findById(id);
  },

  async permanentRemove(id: number): Promise<boolean> {
    const [res] = await dbPool.execute<ResultSetHeader>('DELETE FROM properties WHERE id = ?', [id]);
    return res.affectedRows > 0;
  },
};
