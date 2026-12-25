import type { Request, Response } from 'express';
import { env } from '../../config/env.js';
import { AUTH_COOKIE_NAME } from '../../shared/middlewares/auth.js';
import { recordAuditLog } from '../../shared/services/audit.service.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { authService } from './auth.service.js';
import type {
  CreateStaffUserInput,
  LoginInput,
  RegisterInput,
  UserRole,
} from './auth.types.js';

function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export const authController = {
  async register(req: Request, res: Response): Promise<void> {
    const result = await authService.register(req.body as RegisterInput);
    setAuthCookie(res, result.token);
    sendSuccess(res, result, {
      statusCode: 201,
      message: 'Account created successfully',
    });
  },

  async login(req: Request, res: Response): Promise<void> {
    const result = await authService.login(req.body as LoginInput);
    setAuthCookie(res, result.token);
    await recordAuditLog({
      actorName: result.user.name,
      actorRole: result.user.role,
      module: 'auth',
      action: 'login',
      entityType: 'user',
      entityId: result.user.id,
      summary: `${result.user.name} (${result.user.role}) signed in`,
      ipAddress: req.ip,
    });
    sendSuccess(res, result, {
      message: 'Signed in successfully',
    });
  },

  async logout(_req: Request, res: Response): Promise<void> {
    res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
    sendSuccess(res, { loggedOut: true }, { message: 'Signed out successfully' });
  },

  async me(req: Request, res: Response): Promise<void> {
    const user = await authService.getCurrentUser(req.user!.id);
    sendSuccess(res, { user });
  },

  async listUsers(req: Request, res: Response): Promise<void> {
    const role = typeof req.query.role === 'string' ? req.query.role : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const users = await authService.listUsers({ role, search });
    sendSuccess(res, users, { meta: { total: users.length } });
  },

  async createStaffUser(req: Request, res: Response): Promise<void> {
    const created = await authService.createStaffUser(req.body as CreateStaffUserInput);
    await recordAuditLog({
      actor: req.user,
      module: 'users',
      action: 'create',
      entityType: 'user',
      entityId: created.id,
      summary: `Created user account ${created.email} (${created.role})`,
      ipAddress: req.ip,
    });
    sendSuccess(res, created, {
      statusCode: 201,
      message: 'User account created successfully',
    });
  },

  async updateUserStatus(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const { isActive } = req.body as { isActive: boolean };
    const updated = await authService.updateUserStatus(id, isActive, req.user!.id);
    await recordAuditLog({
      actor: req.user,
      module: 'users',
      action: 'status_change',
      entityType: 'user',
      entityId: id,
      summary: `${updated.isActive ? 'Activated' : 'Deactivated'} user ${updated.email}`,
      ipAddress: req.ip,
    });
    sendSuccess(res, updated, {
      message: `User ${updated.isActive ? 'activated' : 'deactivated'}`,
    });
  },

  async updateUserRole(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const { role } = req.body as { role: UserRole };
    const updated = await authService.updateUserRole(id, role, req.user!.id);
    await recordAuditLog({
      actor: req.user,
      module: 'users',
      action: 'role_change',
      entityType: 'user',
      entityId: id,
      summary: `Changed role of ${updated.email} to ${updated.role}`,
      ipAddress: req.ip,
    });
    sendSuccess(res, updated, {
      message: `User role updated to ${updated.role}`,
    });
  },
};
