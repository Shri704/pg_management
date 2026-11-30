import { Router } from 'express';
import { OperationsController } from '../controllers/operations.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';

export const operationsRouter = Router();

operationsRouter.use(authMiddleware);

operationsRouter.get('/complaints', OperationsController.listComplaints);
operationsRouter.patch('/complaints/:id', requireRole('owner', 'manager'), OperationsController.updateComplaint);

operationsRouter.get('/announcements', OperationsController.listAnnouncements);
operationsRouter.post('/announcements', requireRole('owner', 'manager'), OperationsController.createAnnouncement);
