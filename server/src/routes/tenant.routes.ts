import { Router } from 'express';
import { TenantController } from '../controllers/tenant.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';

export const tenantRouter = Router();

tenantRouter.use(authMiddleware);

tenantRouter.get('/', requireRole('owner', 'manager'), TenantController.list);
tenantRouter.get('/:id', TenantController.getById);
tenantRouter.patch('/:id/status', requireRole('owner', 'manager'), TenantController.updateStatus);
