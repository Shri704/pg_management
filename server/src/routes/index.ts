import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { propertyRouter } from './property.routes.js';
import { checkinRouter } from './checkin.routes.js';
import { tenantRouter } from './tenant.routes.js';
import { financeRouter } from './finance.routes.js';
import { operationsRouter } from './operations.routes.js';
import { dashboardRouter } from './dashboard.routes.js';
import { notificationRouter } from './notification.routes.js';
import { uploadRouter } from './upload.routes.js';
import { aadhaarRouter } from './aadhaar.routes.js';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/properties', propertyRouter);
apiRouter.use('/checkin', checkinRouter);
apiRouter.use('/tenants', tenantRouter);
apiRouter.use('/finance', financeRouter);
apiRouter.use('/operations', operationsRouter);
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/notifications', notificationRouter);
apiRouter.use('/uploads', uploadRouter);
apiRouter.use('/aadhaar', aadhaarRouter);
