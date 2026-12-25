import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';
import { authRepository } from './auth.repository.js';
import type {
  CreateStaffUserInput,
  JwtUserPayload,
  LoginInput,
  PublicUser,
  RegisterInput,
  UserRole,
} from './auth.types.js';

function signUserToken(user: PublicUser): string {
  const payload: JwtUserPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export const authService = {
  async register(input: RegisterInput): Promise<{ user: PublicUser; token: string }> {
    const existing = await authRepository.findRowByEmail(input.email);
    if (existing) {
      throw AppError.conflict('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await authRepository.createUser({
      name: input.name,
      email: input.email,
      phone: input.phone ?? null,
      passwordHash,
      role: 'customer',
    });

    const token = signUserToken(user);
    return { user, token };
  },

  async login(input: LoginInput): Promise<{ user: PublicUser; token: string }> {
    const row = await authRepository.findRowByEmail(input.email);
    if (!row) {
      throw AppError.unauthorized('Invalid email or password');
    }

    if (!row.is_active) {
      throw AppError.forbidden('Your account has been deactivated. Contact an administrator.');
    }

    const valid = await bcrypt.compare(input.password, row.password_hash);
    if (!valid) {
      throw AppError.unauthorized('Invalid email or password');
    }

    const user: PublicUser = {
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      role: row.role,
      avatarUrl: row.avatar_url,
      isActive: Boolean(row.is_active),
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : new Date(row.created_at).toISOString(),
    };

    const token = signUserToken(user);
    return { user, token };
  },

  async getCurrentUser(userId: number): Promise<PublicUser> {
    const user = await authRepository.findById(userId);
    if (!user || !user.isActive) {
      throw AppError.unauthorized('Account is no longer active');
    }
    return user;
  },

  async listUsers(filters: { role?: string; search?: string }): Promise<PublicUser[]> {
    return authRepository.listUsers(filters);
  },

  async createStaffUser(input: CreateStaffUserInput): Promise<PublicUser> {
    const existing = await authRepository.findRowByEmail(input.email);
    if (existing) {
      throw AppError.conflict('A user with this email already exists');
    }
    const passwordHash = await bcrypt.hash(input.password, 10);
    return authRepository.createUser({
      name: input.name,
      email: input.email,
      phone: input.phone ?? null,
      passwordHash,
      role: input.role,
    });
  },

  async updateUserStatus(id: number, isActive: boolean, actorId: number): Promise<PublicUser> {
    if (id === actorId && !isActive) {
      throw AppError.badRequest('You cannot deactivate your own account');
    }
    const updated = await authRepository.updateStatus(id, isActive);
    if (!updated) {
      throw AppError.notFound(`User #${id} not found`);
    }
    return updated;
  },

  async updateUserRole(id: number, role: UserRole, actorId: number): Promise<PublicUser> {
    if (id === actorId && role !== 'super_admin') {
      throw AppError.badRequest('Super Admin cannot downgrade their own role');
    }
    const updated = await authRepository.updateRole(id, role);
    if (!updated) {
      throw AppError.notFound(`User #${id} not found`);
    }
    return updated;
  },
};
