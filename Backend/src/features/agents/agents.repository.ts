import type { ResultSetHeader } from 'mysql2/promise';
import { dbPool } from '../../config/database.js';
import type { Agent, AgentInput, AgentRow } from './agents.types.js';

function parseArray(raw: string | string[] | null): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

function mapRow(row: AgentRow): Agent {
  const created = row.created_at instanceof Date ? row.created_at : new Date(row.created_at);
  return {
    id: row.id,
    userId: row.user_id,
    slug: row.slug,
    name: row.name,
    title: row.title,
    bio: row.bio,
    licenseNumber: row.license_number,
    experienceYears: row.experience_years,
    languages: parseArray(row.languages_json),
    specialties: parseArray(row.specialties_json),
    phone: row.phone,
    whatsapp: row.whatsapp,
    email: row.email,
    photoUrl: row.photo_url,
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    propertiesCount: Number(row.properties_count ?? 0),
    leadsCount: Number(row.leads_count ?? 0),
    convertedCount: Number(row.converted_count ?? 0),
    createdAt: Number.isNaN(created.getTime()) ? new Date().toISOString() : created.toISOString(),
  };
}

const AGENT_WITH_METRICS = `
  SELECT a.*,
         (SELECT COUNT(*) FROM properties p WHERE p.agent_id = a.id AND p.status = 'active') AS properties_count,
         (SELECT COUNT(*) FROM leads l WHERE l.assigned_agent_id = a.id) AS leads_count,
         (SELECT COUNT(*) FROM leads l WHERE l.assigned_agent_id = a.id AND l.status = 'converted') AS converted_count
  FROM agents a
`;

export const agentsRepository = {
  async list(activeOnly: boolean): Promise<Agent[]> {
    const where = activeOnly ? 'WHERE a.is_active = 1' : '';
    const [rows] = await dbPool.query<AgentRow[]>(
      `${AGENT_WITH_METRICS} ${where} ORDER BY a.is_featured DESC, a.id ASC`,
    );
    return rows.map(mapRow);
  },

  async findById(id: number): Promise<Agent | null> {
    const [rows] = await dbPool.query<AgentRow[]>(
      `${AGENT_WITH_METRICS} WHERE a.id = ? LIMIT 1`,
      [id],
    );
    return rows[0] ? mapRow(rows[0]) : null;
  },

  async findBySlug(slug: string): Promise<Agent | null> {
    const [rows] = await dbPool.query<AgentRow[]>(
      `${AGENT_WITH_METRICS} WHERE a.slug = ? LIMIT 1`,
      [slug],
    );
    return rows[0] ? mapRow(rows[0]) : null;
  },

  async create(input: AgentInput & { slug: string }): Promise<Agent> {
    const [res] = await dbPool.execute<ResultSetHeader>(
      `INSERT INTO agents
        (user_id, slug, name, title, bio, license_number, experience_years,
         languages_json, specialties_json, phone, whatsapp, email, photo_url, is_featured, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.userId ?? null,
        input.slug,
        input.name,
        input.title,
        input.bio ?? null,
        input.licenseNumber ?? null,
        input.experienceYears,
        JSON.stringify(input.languages),
        JSON.stringify(input.specialties),
        input.phone,
        input.whatsapp,
        input.email,
        input.photoUrl ?? null,
        input.isFeatured ? 1 : 0,
        input.isActive ? 1 : 0,
      ],
    );
    const created = await this.findById(res.insertId);
    if (!created) throw new Error('Failed to load created agent');
    return created;
  },

  async update(id: number, input: Partial<AgentInput>): Promise<Agent | null> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];

    const mapping: [keyof AgentInput, string, (v: unknown) => string | number | null][] = [
      ['userId', 'user_id', (v) => (v === null ? null : Number(v))],
      ['slug', 'slug', (v) => String(v)],
      ['name', 'name', (v) => String(v)],
      ['title', 'title', (v) => String(v)],
      ['bio', 'bio', (v) => (v === null ? null : String(v))],
      ['licenseNumber', 'license_number', (v) => (v === null ? null : String(v))],
      ['experienceYears', 'experience_years', (v) => Number(v)],
      ['languages', 'languages_json', (v) => JSON.stringify(v)],
      ['specialties', 'specialties_json', (v) => JSON.stringify(v)],
      ['phone', 'phone', (v) => String(v)],
      ['whatsapp', 'whatsapp', (v) => String(v)],
      ['email', 'email', (v) => String(v)],
      ['photoUrl', 'photo_url', (v) => (v === null ? null : String(v))],
      ['isFeatured', 'is_featured', (v) => (v ? 1 : 0)],
      ['isActive', 'is_active', (v) => (v ? 1 : 0)],
    ];

    for (const [key, col, fn] of mapping) {
      if (input[key] !== undefined) {
        fields.push(`${col} = ?`);
        values.push(fn(input[key]));
      }
    }

    if (fields.length > 0) {
      values.push(id);
      const [res] = await dbPool.execute<ResultSetHeader>(
        `UPDATE agents SET ${fields.join(', ')} WHERE id = ?`,
        values,
      );
      if (res.affectedRows === 0) return null;
    }

    return this.findById(id);
  },

  async toggleActive(id: number, isActive: boolean): Promise<Agent | null> {
    const [res] = await dbPool.execute<ResultSetHeader>(
      'UPDATE agents SET is_active = ? WHERE id = ?',
      [isActive ? 1 : 0, id],
    );
    if (res.affectedRows === 0) return null;
    return this.findById(id);
  },

  async remove(id: number): Promise<boolean> {
    const [res] = await dbPool.execute<ResultSetHeader>('DELETE FROM agents WHERE id = ?', [id]);
    return res.affectedRows > 0;
  },
};
