import type { ResultSetHeader } from 'mysql2/promise';
import { dbPool } from '../../config/database.js';
import type { PublicUser, UserRole, UserRow } from './auth.types.js';

function mapRowToPublicUser(row: UserRow): PublicUser {
  const created = row.created_at instanceof Date ? row.created_at : new Date(row.created_at);
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    avatarUrl: row.avatar_url,
    isActive: Boolean(row.is_active),
    createdAt: Number.isNaN(created.getTime()) ? new Date().toISOString() : created.toISOString(),
  };
}

export const authRepository = {
  async findRowByEmail(email: string): Promise<UserRow | null> {
    const [rows] = await dbPool.query<UserRow[]>(
      `SELECT id, name, email, phone, password_hash, role, avatar_url, is_active, created_at, updated_at
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [email],
    );
    return rows[0] ?? null;
  },

  async findById(id: number): Promise<PublicUser | null> {
    const [rows] = await dbPool.query<UserRow[]>(
      `SELECT id, name, email, phone, password_hash, role, avatar_url, is_active, created_at, updated_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [id],
    );
    const row = rows[0];
    return row ? mapRowToPublicUser(row) : null;
  },

  async createUser(input: {
    name: string;
    email: string;
    phone: string | null;
    passwordHash: string;
    role: UserRole;
  }): Promise<PublicUser> {
    const [result] = await dbPool.execute<ResultSetHeader>(
      `INSERT INTO users (name, email, phone, password_hash, role, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [input.name, input.email, input.phone, input.passwordHash, input.role],
    );

    const created = await this.findById(result.insertId);
    if (!created) {
      throw new Error('Failed to load newly created user');
    }
    return created;
  },

  async listUsers(filters: { role?: string; search?: string }): Promise<PublicUser[]> {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (filters.role && filters.role !== 'all') {
      conditions.push('role = ?');
      params.push(filters.role);
    }

    if (filters.search && filters.search.trim().length > 0) {
      const term = `%${filters.search.trim()}%`;
      conditions.push('(name LIKE ? OR email LIKE ? OR phone LIKE ?)');
      params.push(term, term, term);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await dbPool.query<UserRow[]>(
      `SELECT id, name, email, phone, password_hash, role, avatar_url, is_active, created_at, updated_at
       FROM users
       ${where}
       ORDER BY created_at DESC`,
      params,
    );
    return rows.map(mapRowToPublicUser);
  },

  async updateStatus(id: number, isActive: boolean): Promise<PublicUser | null> {
    const [result] = await dbPool.execute<ResultSetHeader>(
      'UPDATE users SET is_active = ? WHERE id = ?',
      [isActive ? 1 : 0, id],
    );
    if (result.affectedRows === 0) return null;
    return this.findById(id);
  },

  async updateRole(id: number, role: UserRole): Promise<PublicUser | null> {
    const [result] = await dbPool.execute<ResultSetHeader>(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, id],
    );
    if (result.affectedRows === 0) return null;
    return this.findById(id);
  },
};
