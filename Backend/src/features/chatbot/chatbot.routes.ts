import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../../shared/middlewares/auth.js';
import { requirePermission } from '../../shared/middlewares/permissions.js';
import { validate } from '../../shared/middlewares/validate.js';
import { chatbotController } from './chatbot.controller.js';
import {
  createOptionSchema,
  createQuestionSchema,
  createRuleSchema,
  idParamSchema,
  matchInventorySchema,
  postActionSchema,
  submitChatbotLeadSchema,
  updateChatbotConfigSchema,
  updateQuestionSchema,
  upsertSessionSchema,
} from './chatbot.schema.js';

const router = Router();
const adminGuard = [requireAuth, requirePermission('cms:manage')] as const;

const chatbotLeadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

// Public conversational endpoints
router.get('/config', chatbotController.getPublicConfig);
router.post('/sessions', validate({ body: upsertSessionSchema }), chatbotController.upsertSession);
router.post('/match', validate({ body: matchInventorySchema }), chatbotController.matchInventory);
router.post(
  '/leads',
  chatbotLeadLimiter,
  validate({ body: submitChatbotLeadSchema }),
  chatbotController.submitLead,
);
router.post(
  '/leads/:id/action',
  validate({ params: idParamSchema, body: postActionSchema }),
  chatbotController.postAction,
);

// Admin Chatbot Management endpoints
router.get('/admin/overview', ...adminGuard, chatbotController.getAdminOverview);
router.put(
  '/admin/config',
  ...adminGuard,
  validate({ body: updateChatbotConfigSchema }),
  chatbotController.updateConfig,
);
router.post(
  '/admin/questions',
  ...adminGuard,
  validate({ body: createQuestionSchema }),
  chatbotController.createQuestion,
);
router.put(
  '/admin/questions/:id',
  ...adminGuard,
  validate({ params: idParamSchema, body: updateQuestionSchema }),
  chatbotController.updateQuestion,
);
router.delete(
  '/admin/questions/:id',
  ...adminGuard,
  validate({ params: idParamSchema }),
  chatbotController.deleteQuestion,
);
router.post(
  '/admin/questions/:id/options',
  ...adminGuard,
  validate({ params: idParamSchema, body: createOptionSchema }),
  chatbotController.createOption,
);
router.delete(
  '/admin/options/:id',
  ...adminGuard,
  validate({ params: idParamSchema }),
  chatbotController.deleteOption,
);
router.post(
  '/admin/rules',
  ...adminGuard,
  validate({ body: createRuleSchema }),
  chatbotController.createRule,
);
router.delete(
  '/admin/rules/:id',
  ...adminGuard,
  validate({ params: idParamSchema }),
  chatbotController.deleteRule,
);
router.get(
  '/admin/conversations/:id',
  requireAuth,
  requirePermission('leads:view'),
  validate({ params: idParamSchema }),
  chatbotController.getConversationDetail,
);

export const chatbotRoutes = router;
