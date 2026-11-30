import { Response, NextFunction } from 'express';
import { FinanceService } from '../services/finance.service.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../types/index.js';

export class FinanceController {
  static async listInvoices(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const invoices = await FinanceService.listInvoices(orgId);
      return ApiResponseHelper.success(res, invoices);
    } catch (err) {
      next(err);
    }
  }

  static async getInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { id } = req.params;
      const orgId = req.user?.role === 'owner' ? req.user?.orgId : undefined;
      const invoice = await FinanceService.getInvoice(id, orgId);
      return ApiResponseHelper.success(res, invoice);
    } catch (err) {
      next(err);
    }
  }

  static async createInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const invoice = await FinanceService.createInvoice(orgId, req.body);
      return ApiResponseHelper.success(res, invoice, 'Invoice created', 201);
    } catch (err) {
      next(err);
    }
  }

  static async listExpenses(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const expenses = await FinanceService.listExpenses(orgId);
      return ApiResponseHelper.success(res, expenses);
    } catch (err) {
      next(err);
    }
  }

  static async createExpense(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const expense = await FinanceService.createExpense(orgId, req.body);
      return ApiResponseHelper.success(res, expense, 'Expense recorded', 201);
    } catch (err) {
      next(err);
    }
  }
}
