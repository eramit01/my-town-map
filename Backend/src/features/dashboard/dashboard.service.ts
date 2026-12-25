import type { RowDataPacket } from 'mysql2/promise';
import { dbPool } from '../../config/database.js';

interface CountRow extends RowDataPacket {
  total: number;
}

interface LabelCountRow extends RowDataPacket {
  label: string;
  count: number;
}

interface TypeMetricsRow extends RowDataPacket {
  property_type: string;
  listings: number;
  total_value: number | string;
}

interface RecentLeadRow extends RowDataPacket {
  id: number;
  name: string;
  phone: string;
  source: string;
  status: string;
  priority: string;
  property_title: string | null;
  created_at: Date | string;
}

interface RecentPropertyRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  location: string;
  price: number | string;
  listing_type: string;
  status: string;
  views_count: number;
  created_at: Date | string;
}

interface RecentActivityRow extends RowDataPacket {
  id: number;
  lead_id: number;
  lead_name: string | null;
  actor_name: string | null;
  action: string;
  created_at: Date | string;
}

function getDateFilterClause(range: string, column = 'created_at'): string {
  if (range === '7d') return `AND ${column} >= DATE_SUB(NOW(), INTERVAL 7 DAY)`;
  if (range === '30d') return `AND ${column} >= DATE_SUB(NOW(), INTERVAL 30 DAY)`;
  if (range === '90d') return `AND ${column} >= DATE_SUB(NOW(), INTERVAL 90 DAY)`;
  return '';
}

export const dashboardService = {
  async getStats(range = 'all') {
    const leadDateClause = getDateFilterClause(range, 'created_at');

    const [
      [totalProps],
      [activeProps],
      [draftProps],
      [archivedProps],
      [featuredProps],
      [soldProps],
      [rentedProps],
      [viewsRow],
      [totalLeads],
      [newLeads],
      [convertedLeads],
      [scheduledVisits],
      [pendingFollowUps],
      [totalAgents],
      [leadStatuses],
      [leadSources],
      [popularLocations],
      [propertyByType],
      [recentLeads],
      [recentProperties],
      [recentActivities],
    ] = await Promise.all([
      dbPool.query<CountRow[]>('SELECT COUNT(*) AS total FROM properties WHERE deleted_at IS NULL'),
      dbPool.query<CountRow[]>("SELECT COUNT(*) AS total FROM properties WHERE status = 'active' AND deleted_at IS NULL"),
      dbPool.query<CountRow[]>("SELECT COUNT(*) AS total FROM properties WHERE status = 'draft' AND deleted_at IS NULL"),
      dbPool.query<CountRow[]>("SELECT COUNT(*) AS total FROM properties WHERE status = 'archived' AND deleted_at IS NULL"),
      dbPool.query<CountRow[]>('SELECT COUNT(*) AS total FROM properties WHERE is_featured = 1 AND deleted_at IS NULL'),
      dbPool.query<CountRow[]>("SELECT COUNT(*) AS total FROM properties WHERE status = 'sold' AND deleted_at IS NULL"),
      dbPool.query<CountRow[]>("SELECT COUNT(*) AS total FROM properties WHERE status = 'rented' AND deleted_at IS NULL"),
      dbPool.query<CountRow[]>('SELECT COALESCE(SUM(views_count), 0) AS total FROM properties WHERE deleted_at IS NULL'),
      dbPool.query<CountRow[]>(`SELECT COUNT(*) AS total FROM leads WHERE 1=1 ${leadDateClause}`),
      dbPool.query<CountRow[]>(`SELECT COUNT(*) AS total FROM leads WHERE status = 'new' ${leadDateClause}`),
      dbPool.query<CountRow[]>(`SELECT COUNT(*) AS total FROM leads WHERE status = 'converted' ${leadDateClause}`),
      dbPool.query<CountRow[]>(
        `SELECT COUNT(*) AS total FROM leads WHERE status = 'site_visit_scheduled' ${leadDateClause}`,
      ),
      dbPool.query<CountRow[]>(
        "SELECT COUNT(*) AS total FROM leads WHERE follow_up_date IS NOT NULL AND follow_up_date <= DATE_ADD(NOW(), INTERVAL 7 DAY) AND status NOT IN ('converted', 'lost')",
      ),
      dbPool.query<CountRow[]>('SELECT COUNT(*) AS total FROM agents WHERE is_active = 1'),
      dbPool.query<LabelCountRow[]>(
        `SELECT status AS label, COUNT(*) AS count FROM leads WHERE 1=1 ${leadDateClause} GROUP BY status ORDER BY count DESC`,
      ),
      dbPool.query<LabelCountRow[]>(
        `SELECT source AS label, COUNT(*) AS count FROM leads WHERE 1=1 ${leadDateClause} GROUP BY source ORDER BY count DESC`,
      ),
      dbPool.query<LabelCountRow[]>(
        'SELECT location AS label, COUNT(*) AS count FROM properties WHERE deleted_at IS NULL GROUP BY location ORDER BY count DESC LIMIT 6',
      ),
      dbPool.query<TypeMetricsRow[]>(
        `SELECT property_type, COUNT(*) AS listings, COALESCE(SUM(price), 0) AS total_value
         FROM properties
         WHERE deleted_at IS NULL
         GROUP BY property_type
         ORDER BY listings DESC`,
      ),
      dbPool.query<RecentLeadRow[]>(
        `SELECT l.id, l.name, l.phone, l.source, l.status, l.priority, p.title AS property_title, l.created_at
         FROM leads l
         LEFT JOIN properties p ON p.id = l.property_id
         ORDER BY l.created_at DESC
         LIMIT 6`,
      ),
      dbPool.query<RecentPropertyRow[]>(
        `SELECT id, slug, title, location, price, listing_type, status, views_count, created_at
         FROM properties
         WHERE deleted_at IS NULL
         ORDER BY created_at DESC
         LIMIT 6`,
      ),
      dbPool.query<RecentActivityRow[]>(
        `SELECT a.id, a.lead_id, l.name AS lead_name, a.actor_name, a.action, a.created_at
         FROM lead_activities a
         LEFT JOIN leads l ON l.id = a.lead_id
         ORDER BY a.created_at DESC
         LIMIT 8`,
      ),
    ]);

    const leadsTotal = Number(totalLeads[0]?.total ?? 0);
    const convertedTotal = Number(convertedLeads[0]?.total ?? 0);
    const conversionRate =
      leadsTotal > 0 ? Math.round((convertedTotal / leadsTotal) * 1000) / 10 : 0;

    return {
      range,
      kpis: {
        totalProperties: Number(totalProps[0]?.total ?? 0),
        activeListings: Number(activeProps[0]?.total ?? 0),
        draftProperties: Number(draftProps[0]?.total ?? 0),
        archivedProperties: Number(archivedProps[0]?.total ?? 0),
        featuredProperties: Number(featuredProps[0]?.total ?? 0),
        soldProperties: Number(soldProps[0]?.total ?? 0),
        rentedProperties: Number(rentedProps[0]?.total ?? 0),
        totalPropertyViews: Number(viewsRow[0]?.total ?? 0),
        totalLeads: leadsTotal,
        newInquiries: Number(newLeads[0]?.total ?? 0),
        scheduledSiteVisits: Number(scheduledVisits[0]?.total ?? 0),
        pendingFollowUps: Number(pendingFollowUps[0]?.total ?? 0),
        conversionRate,
        totalAgents: Number(totalAgents[0]?.total ?? 0),
      },
      leadPipeline: leadStatuses.map((r) => ({ status: r.label, count: Number(r.count) })),
      leadSources: leadSources.map((r) => ({ source: r.label, count: Number(r.count) })),
      popularLocations: popularLocations.map((r) => ({ location: r.label, count: Number(r.count) })),
      portfolioByType: propertyByType.map((r) => ({
        propertyType: r.property_type,
        listings: Number(r.listings),
        totalValue: Number(r.total_value),
      })),
      recentLeads: recentLeads.map((r) => ({
        id: r.id,
        name: r.name,
        phone: r.phone,
        source: r.source,
        status: r.status,
        priority: r.priority ?? 'medium',
        propertyTitle: r.property_title,
        createdAt:
          r.created_at instanceof Date ? r.created_at.toISOString() : new Date(r.created_at).toISOString(),
      })),
      recentProperties: recentProperties.map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        location: r.location,
        price: Number(r.price),
        listingType: r.listing_type,
        status: r.status,
        viewsCount: r.views_count,
        createdAt:
          r.created_at instanceof Date ? r.created_at.toISOString() : new Date(r.created_at).toISOString(),
      })),
      recentActivities: recentActivities.map((r) => ({
        id: r.id,
        leadId: r.lead_id,
        leadName: r.lead_name,
        actorName: r.actor_name,
        action: r.action,
        createdAt:
          r.created_at instanceof Date ? r.created_at.toISOString() : new Date(r.created_at).toISOString(),
      })),
    };
  },
};
