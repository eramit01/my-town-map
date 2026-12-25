import { Router } from 'express';
import { agentsRoutes } from '../features/agents/agents.routes.js';
import { announcementsRoutes } from '../features/announcements/announcements.routes.js';
import { auditRoutes } from '../features/audit/audit.routes.js';
import { authRoutes } from '../features/auth/auth.routes.js';
import { categoriesRoutes } from '../features/categories/categories.routes.js';
import { chatbotRoutes } from '../features/chatbot/chatbot.routes.js';
import { cmsRoutes } from '../features/cms/cms.routes.js';
import { dashboardRoutes } from '../features/dashboard/dashboard.routes.js';
import { healthRoutes } from '../features/health/health.routes.js';
import { heroRoutes } from '../features/hero/hero.routes.js';
import { leadsRoutes } from '../features/leads/leads.routes.js';
import { locationsRoutes } from '../features/locations/locations.routes.js';
import { mediaRoutes } from '../features/media/media.routes.js';
import { partnersRoutes } from '../features/partners/partners.routes.js';
import { propertiesRoutes } from '../features/properties/properties.routes.js';
import { seoRoutes } from '../features/seo/seo.routes.js';

const apiRouter = Router();

// Feature routes
apiRouter.use('/health', healthRoutes);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/dashboard', dashboardRoutes);
apiRouter.use('/announcements', announcementsRoutes);
apiRouter.use('/hero', heroRoutes);
apiRouter.use('/categories', categoriesRoutes);
apiRouter.use('/locations', locationsRoutes);
apiRouter.use('/properties', propertiesRoutes);
apiRouter.use('/agents', agentsRoutes);
apiRouter.use('/leads', leadsRoutes);
apiRouter.use('/media', mediaRoutes);
apiRouter.use('/partners', partnersRoutes);
apiRouter.use('/seo', seoRoutes);
apiRouter.use('/cms', cmsRoutes);
apiRouter.use('/chatbot', chatbotRoutes);
apiRouter.use('/audit', auditRoutes);

export { apiRouter };
