import { Router } from 'express';
import { DashboardController } from '../controllers/dashboard.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';

export const dashboardRouter = Router();

dashboardRouter.use(authMiddleware);

dashboardRouter.get('/owner', requireRole('owner', 'manager'), DashboardController.getOwnerMetrics);
dashboardRouter.get('/student', requireRole('tenant'), DashboardController.getStudentDashboard);
