import { Router } from 'express';
import { FinanceController } from '../controllers/finance.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';

export const financeRouter = Router();

financeRouter.use(authMiddleware);

financeRouter.get('/invoices', FinanceController.listInvoices);
financeRouter.get('/invoices/:id', FinanceController.getInvoice);
financeRouter.post('/invoices', requireRole('owner', 'manager'), FinanceController.createInvoice);

financeRouter.get('/expenses', requireRole('owner', 'manager'), FinanceController.listExpenses);
financeRouter.post('/expenses', requireRole('owner', 'manager'), FinanceController.createExpense);
