import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../types/index.js';

export class AuthController {
  static async registerOwner(req: Request, res: Response, next: NextFunction): Promise<any> {
    try {
      const { phone, password, full_name, org_name } = req.body;
      const result = await AuthService.registerOwner(phone, password, full_name, org_name);
      return ApiResponseHelper.success(res, result, 'PG registration submitted. Awaiting SuperAdmin approval.', 201);
    } catch (err) {
      next(err);
    }
  }

  static async registerStudent(req: Request, res: Response, next: NextFunction): Promise<any> {
    try {
      const { phone, password, full_name, property_id } = req.body;
      const result = await AuthService.registerStudent(phone, password, full_name, property_id);
      return ApiResponseHelper.success(res, result, 'Student account registered successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  static async login(req: Request, res: Response, next: NextFunction): Promise<any> {
    try {
      const { phone, password } = req.body;
      const result = await AuthService.login(phone, password);
      return ApiResponseHelper.success(res, result, 'Login successful');
    } catch (err) {
      next(err);
    }
  }

  static async listOwners(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const owners = await AuthService.listOwners();
      return ApiResponseHelper.success(res, owners, 'PG Owners list retrieved');
    } catch (err) {
      next(err);
    }
  }

  static async approveOwner(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { id } = req.params;
      const result = await AuthService.approveOwner(id);
      return ApiResponseHelper.success(res, result, 'PG Owner approved successfully');
    } catch (err) {
      next(err);
    }
  }

  static async rejectOwner(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { id } = req.params;
      const result = await AuthService.rejectOwner(id);
      return ApiResponseHelper.success(res, result, 'PG Owner request rejected');
    } catch (err) {
      next(err);
    }
  }

  static async suspendOwner(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { id } = req.params;
      const result = await AuthService.suspendOwner(id);
      return ApiResponseHelper.success(res, result, 'PG suspended successfully');
    } catch (err) {
      next(err);
    }
  }

  static async reactivateOwner(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { id } = req.params;
      const result = await AuthService.reactivateOwner(id);
      return ApiResponseHelper.success(res, result, 'PG reactivated successfully');
    } catch (err) {
      next(err);
    }
  }

  static async deleteOwner(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { id } = req.params;
      const result = await AuthService.deleteOwner(id);
      return ApiResponseHelper.success(res, result, 'PG Owner permanently deleted');
    } catch (err) {
      next(err);
    }
  }

  static async listAllUsers(_req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const users = await AuthService.listAllUsers();
      return ApiResponseHelper.success(res, users, 'All platform users retrieved');
    } catch (err) {
      next(err);
    }
  }

  static async hardDeleteUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { id } = req.params;
      const result = await AuthService.hardDeleteUser(id);
      return ApiResponseHelper.success(res, result, 'User permanently hard-deleted');
    } catch (err) {
      next(err);
    }
  }

  static async resetResidentPassword(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { phone, new_password } = req.body || {};
      const result = await AuthService.resetResidentPassword(phone, new_password);
      return ApiResponseHelper.success(res, result, result.message);
    } catch (err) {
      next(err);
    }
  }

  static async linkStudentProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { phone, full_name } = req.body;
      const userId = req.user!.id;
      const result = await AuthService.linkStudentProfile(userId, phone, full_name);
      return ApiResponseHelper.success(res, result, 'Student profile linked successfully');
    } catch (err) {
      next(err);
    }
  }

  static async getMe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      return ApiResponseHelper.success(res, req.user);
    } catch (err) {
      next(err);
    }
  }

  static async changePassword(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { current_password, new_password } = req.body || {};
      // Phone ALWAYS comes from the verified session — a user can only change their own password
      const result = await AuthService.changeOwnPassword(req.user?.phone || '', current_password, new_password);
      return ApiResponseHelper.success(res, result, result.message);
    } catch (err) {
      next(err);
    }
  }
}
