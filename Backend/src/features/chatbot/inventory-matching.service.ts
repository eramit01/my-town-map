import type { RowDataPacket } from 'mysql2/promise';
import { dbPool } from '../../config/database.js';
import type { ChatbotAnswers } from './chatbot.types.js';

interface MatchedPropertyRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  property_type: string;
  listing_type: 'buy' | 'rent' | 'lease';
  category: string;
  price: number | string;
  price_on_request: number;
  location: string;
  city: string;
  bedrooms: number;
  carpet_area: number;
  area_unit: string;
  featured_image: string | null;
}

function parseBedroomsFromConfig(config?: string): number | null {
  if (!config) return null;
  if (config.includes('1 RK') || config.includes('1 BHK')) return 1;
  if (config.includes('2 BHK')) return 2;
  if (config.includes('3 BHK')) return 3;
  if (config.includes('4 BHK')) return 4;
  return null;
}

export const inventoryMatchingService = {
  /**
   * Checks ONLY real, active, non-deleted properties in MySQL.
   * Strictly excludes Plot/Land categories per chatbot scope.
   */
  async findMatchingProperties(answers: ChatbotAnswers) {
    const conditions: string[] = [
      "p.status = 'active'",
      'p.deleted_at IS NULL',
      "LOWER(p.property_type) NOT LIKE '%plot%'",
      "LOWER(p.property_type) NOT LIKE '%land%'",
      "LOWER(p.category) <> 'plot'",
    ];
    const params: (string | number)[] = [];

    // 1. Listing type: Buy vs Rent/Lease
    const isRent =
      answers.requirement === 'rent' ||
      (answers.requirement === 'commercial' && answers.commercialIntent === 'rent_commercial');
    if (isRent) {
      conditions.push("p.listing_type IN ('rent', 'lease')");
    } else if (answers.requirement === 'buy' || answers.commercialIntent === 'buy_commercial') {
      conditions.push("p.listing_type = 'buy'");
    }

    // 2. Commercial vs Residential category
    if (answers.requirement === 'commercial') {
      conditions.push(
        "(LOWER(p.category) = 'commercial' OR LOWER(p.property_type) LIKE '%commercial%' OR LOWER(p.property_type) LIKE '%office%' OR LOWER(p.property_type) LIKE '%retail%' OR LOWER(p.property_type) LIKE '%shop%' OR LOWER(p.property_type) LIKE '%warehouse%')",
      );
    } else if (answers.requirement === 'buy' || answers.requirement === 'rent') {
      conditions.push("LOWER(p.category) <> 'commercial'");
    }

    // 3. Preferred Locations (multi-select OR custom text)
    const locTerms = [
      ...(answers.locations ?? []).filter((l) => l && l.toLowerCase() !== 'other'),
      ...(answers.customLocation?.trim() ? [answers.customLocation.trim()] : []),
      ...(answers.locations?.length ? [] : (answers.cities ?? []).filter((c) => c !== 'Other' && c !== 'Other Location')),
    ];

    if (locTerms.length > 0) {
      const locClauses = locTerms.map(() => '(p.location LIKE ? OR p.city LIKE ? OR p.address LIKE ?)');
      conditions.push(`(${locClauses.join(' OR ')})`);
      for (const term of locTerms) {
        const like = `%${term}%`;
        params.push(like, like, like);
      }
    }

    // 4. Budget Min / Max (skip filter when "Not Decided")
    const hasBudgetFilter =
      (answers.budgetMin !== null && answers.budgetMin !== undefined) ||
      (answers.budgetMax !== null && answers.budgetMax !== undefined);

    if (answers.budgetMin !== null && answers.budgetMin !== undefined && answers.budgetMin > 0) {
      conditions.push('p.price >= ?');
      params.push(answers.budgetMin);
    }
    if (answers.budgetMax !== null && answers.budgetMax !== undefined && answers.budgetMax > 0) {
      // Allow +10% practical negotiation headroom on max budget
      conditions.push('p.price <= ?');
      params.push(Math.round(answers.budgetMax * 1.1));
    }

    // 5. Residential BHK configuration
    if (answers.requirement !== 'commercial') {
      const bhk = parseBedroomsFromConfig(answers.configuration);
      if (bhk !== null) {
        if (bhk >= 4) {
          conditions.push('p.bedrooms >= 4');
        } else {
          conditions.push('p.bedrooms = ?');
          params.push(bhk);
        }
      }
    }

    const sql = `
      SELECT p.id, p.slug, p.title, p.property_type, p.listing_type, p.category,
             p.price, p.price_on_request, p.location, p.city, p.bedrooms,
             p.carpet_area, p.area_unit,
             (
               SELECT pm.url
               FROM property_media pm
               WHERE pm.property_id = p.id AND pm.media_type = 'image'
               ORDER BY pm.is_featured DESC, pm.display_order ASC, pm.id ASC
               LIMIT 1
             ) AS featured_image
      FROM properties p
      WHERE ${conditions.join(' AND ')}
      ORDER BY p.is_featured DESC, p.created_at DESC
      LIMIT 3
    `;

    const [rows] = await dbPool.query<MatchedPropertyRow[]>(sql, params);

    const matches = rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      propertyType: r.property_type,
      listingType: r.listing_type,
      category: r.category,
      price: Number(r.price),
      priceOnRequest: Boolean(r.price_on_request),
      location: r.location,
      city: r.city,
      bedrooms: r.bedrooms,
      carpetArea: r.carpet_area,
      areaUnit: r.area_unit,
      featuredImage: r.featured_image ?? '/images/properties/penthouse.jpg',
    }));

    return {
      matches,
      totalMatches: matches.length,
      budgetMatchedInventory: matches.length > 0 && hasBudgetFilter,
    };
  },
};
