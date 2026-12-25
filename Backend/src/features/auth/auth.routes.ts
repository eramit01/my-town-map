import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../../shared/middlewares/auth.js';
import { requirePermission } from '../../shared/middlewares/permissions.js';
import { validate } from '../../shared/middlewares/validate.js';
import { authController } from './auth.controller.js';
import {
  createStaffUserSchema,
  loginSchema,
  registerSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
  userIdParamSchema,
} from './auth.schema.js';

const router = Router();

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'AUTH_RATE_LIMITED',
      message: 'Too many authentication attempts. Please try again later.',
    },
  },
});

router.post('/register', authRateLimiter, validate({ body: registerSchema }), authController.register);
router.post('/login', authRateLimiter, validate({ body: loginSchema }), authController.login);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.me);

// Team & User Management (Permission-controlled RBAC)
router.get('/users', requireAuth, requirePermission('users:manage'), authController.listUsers);
router.post(
  '/users',
  requireAuth,
  requirePermission('users:manage'),
  validate({ body: createStaffUserSchema }),
  authController.createStaffUser,
);
router.patch(
  '/users/:id/status',
  requireAuth,
  requirePermission('users:manage'),
  validate({ params: userIdParamSchema, body: updateUserStatusSchema }),
  authController.updateUserStatus,
);
router.patch(
  '/users/:id/role',
  requireAuth,
  requirePermission('roles:manage'),
  validate({ params: userIdParamSchema, body: updateUserRoleSchema }),
  authController.updateUserRole,
);

export const authRoutes = router;
