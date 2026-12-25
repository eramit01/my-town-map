import type { ResultSetHeader } from 'mysql2/promise';
import { dbPool } from '../../config/database.js';
import type {
  Announcement,
  AnnouncementRow,
  CreateAnnouncementInput,
  ReorderAnnouncementItem,
  UpdateAnnouncementInput,
} from './announcements.types.js';

function toIsoStringOrNull(value: Date | string | null): string | null {
  if (value === null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function toIsoString(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function toMysqlDateTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

function mapRowToAnnouncement(row: AnnouncementRow): Announcement {
  return {
    id: row.id,
    message: row.message,
    badge: row.badge,
    linkUrl: row.link_url,
    linkLabel: row.link_label,
    variant: row.variant,
    isActive: Boolean(row.is_active),
    displayOrder: row.display_order,
    startsAt: toIsoStringOrNull(row.starts_at),
    endsAt: toIsoStringOrNull(row.ends_at),
    createdAt: toIsoString(row.created_at),
    updatedAt: toIsoString(row.updated_at),
  };
}

export const announcementsRepository = {
  async findActive(): Promise<Announcement[]> {
    const [rows] = await dbPool.query<AnnouncementRow[]>(
      `SELECT id, message, badge, link_url, link_label, variant, is_active, display_order,
              starts_at, ends_at, created_at, updated_at
       FROM announcements
       WHERE is_active = 1
         AND (starts_at IS NULL OR starts_at <= UTC_TIMESTAMP())
         AND (ends_at IS NULL OR ends_at >= UTC_TIMESTAMP())
       ORDER BY display_order ASC, id DESC`,
    );
    return rows.map(mapRowToAnnouncement);
  },

  async findAll(): Promise<Announcement[]> {
    const [rows] = await dbPool.query<AnnouncementRow[]>(
      `SELECT id, message, badge, link_url, link_label, variant, is_active, display_order,
              starts_at, ends_at, created_at, updated_at
       FROM announcements
       ORDER BY display_order ASC, id DESC`,
    );
    return rows.map(mapRowToAnnouncement);
  },

  async findById(id: number): Promise<Announcement | null> {
    const [rows] = await dbPool.query<AnnouncementRow[]>(
      `SELECT id, message, badge, link_url, link_label, variant, is_active, display_order,
              starts_at, ends_at, created_at, updated_at
       FROM announcements
       WHERE id = ?
       LIMIT 1`,
      [id],
    );
    const row = rows[0];
    return row ? mapRowToAnnouncement(row) : null;
  },

  async create(input: CreateAnnouncementInput): Promise<Announcement> {
    const [result] = await dbPool.execute<ResultSetHeader>(
      `INSERT INTO announcements
        (message, badge, link_url, link_label, variant, is_active, display_order, starts_at, ends_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.message,
        input.badge ?? null,
        input.linkUrl ?? null,
        input.linkLabel ?? null,
        input.variant,
        input.isActive ? 1 : 0,
        input.displayOrder,
        toMysqlDateTime(input.startsAt),
        toMysqlDateTime(input.endsAt),
      ],
    );

    const created = await this.findById(result.insertId);
    if (!created) {
      throw new Error('Failed to load newly created announcement');
    }
    return created;
  },

  async update(id: number, input: UpdateAnnouncementInput): Promise<Announcement | null> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];

    if (input.message !== undefined) {
      fields.push('message = ?');
      values.push(input.message);
    }
    if (input.badge !== undefined) {
      fields.push('badge = ?');
      values.push(input.badge);
    }
    if (input.linkUrl !== undefined) {
      fields.push('link_url = ?');
      values.push(input.linkUrl);
    }
    if (input.linkLabel !== undefined) {
      fields.push('link_label = ?');
      values.push(input.linkLabel);
    }
    if (input.variant !== undefined) {
      fields.push('variant = ?');
      values.push(input.variant);
    }
    if (input.isActive !== undefined) {
      fields.push('is_active = ?');
      values.push(input.isActive ? 1 : 0);
    }
    if (input.displayOrder !== undefined) {
      fields.push('display_order = ?');
      values.push(input.displayOrder);
    }
    if (input.startsAt !== undefined) {
      fields.push('starts_at = ?');
      values.push(toMysqlDateTime(input.startsAt));
    }
    if (input.endsAt !== undefined) {
      fields.push('ends_at = ?');
      values.push(toMysqlDateTime(input.endsAt));
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    values.push(id);
    const [result] = await dbPool.execute<ResultSetHeader>(
      `UPDATE announcements SET ${fields.join(', ')} WHERE id = ?`,
      values,
    );

    if (result.affectedRows === 0) {
      return null;
    }

    return this.findById(id);
  },

  async toggleActive(id: number, isActive: boolean): Promise<Announcement | null> {
    const [result] = await dbPool.execute<ResultSetHeader>(
      'UPDATE announcements SET is_active = ? WHERE id = ?',
      [isActive ? 1 : 0, id],
    );
    if (result.affectedRows === 0) {
      return null;
    }
    return this.findById(id);
  },

  async reorder(items: ReorderAnnouncementItem[]): Promise<Announcement[]> {
    const connection = await dbPool.getConnection();
    try {
      await connection.beginTransaction();
      for (const item of items) {
        await connection.execute('UPDATE announcements SET display_order = ? WHERE id = ?', [
          item.displayOrder,
          item.id,
        ]);
      }
      await connection.commit();
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

    return this.findAll();
  },

  async remove(id: number): Promise<boolean> {
    const [result] = await dbPool.execute<ResultSetHeader>(
      'DELETE FROM announcements WHERE id = ?',
      [id],
    );
    return result.affectedRows > 0;
  },
};
