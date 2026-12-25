import { Router } from 'express';
import { requireAuth } from '../../shared/middlewares/auth.js';
import { requirePermission } from '../../shared/middlewares/permissions.js';
import { validate } from '../../shared/middlewares/validate.js';
import { imageUpload } from '../../shared/services/storage.service.js';
import { propertiesController } from './properties.controller.js';
import {
  addMediaUrlSchema,
  createPropertySchema,
  propertyIdParamSchema,
  propertyMediaParamSchema,
  reorderMediaSchema,
  updatePropertySchema,
  updatePropertyStatusSchema,
} from './properties.schema.js';

const router = Router();

// Public routes
router.get('/', propertiesController.listPublic);
router.get('/slug/:slug', propertiesController.getBySlug);

// Protected Admin / Staff routes
router.get('/admin', requireAuth, requirePermission('properties:view'), propertiesController.listAdmin);
router.get(
  '/:id',
  requireAuth,
  requirePermission('properties:view'),
  validate({ params: propertyIdParamSchema }),
  propertiesController.getById,
);
router.post(
  '/',
  requireAuth,
  requirePermission('properties:create'),
  validate({ body: createPropertySchema }),
  propertiesController.create,
);
router.put(
  '/:id',
  requireAuth,
  requirePermission('properties:edit'),
  validate({ params: propertyIdParamSchema, body: updatePropertySchema }),
  propertiesController.update,
);
router.patch(
  '/:id/status',
  requireAuth,
  requirePermission('properties:publish'),
  validate({ params: propertyIdParamSchema, body: updatePropertyStatusSchema }),
  propertiesController.updateStatus,
);
router.post(
  '/:id/duplicate',
  requireAuth,
  requirePermission('properties:create'),
  validate({ params: propertyIdParamSchema }),
  propertiesController.duplicate,
);
router.post(
  '/:id/restore',
  requireAuth,
  requirePermission('properties:delete'),
  validate({ params: propertyIdParamSchema }),
  propertiesController.restore,
);
router.post(
  '/:id/media/upload',
  requireAuth,
  requirePermission('properties:edit'),
  validate({ params: propertyIdParamSchema }),
  imageUpload.array('files', 12),
  propertiesController.uploadMedia,
);
router.post(
  '/:id/media',
  requireAuth,
  requirePermission('properties:edit'),
  validate({ params: propertyIdParamSchema, body: addMediaUrlSchema }),
  propertiesController.addMediaUrl,
);
router.patch(
  '/:id/media/reorder',
  requireAuth,
  requirePermission('properties:edit'),
  validate({ params: propertyIdParamSchema, body: reorderMediaSchema }),
  propertiesController.reorderMedia,
);
router.patch(
  '/:id/media/:mediaId/featured',
  requireAuth,
  requirePermission('properties:edit'),
  validate({ params: propertyMediaParamSchema }),
  propertiesController.setFeaturedMedia,
);
router.delete(
  '/:id/media/:mediaId',
  requireAuth,
  requirePermission('properties:edit'),
  validate({ params: propertyMediaParamSchema }),
  propertiesController.deleteMedia,
);
router.delete(
  '/:id',
  requireAuth,
  requirePermission('properties:delete'),
  validate({ params: propertyIdParamSchema }),
  propertiesController.remove,
);

export const propertiesRoutes = router;
