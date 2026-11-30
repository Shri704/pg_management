import { Response, NextFunction } from 'express';
import { PropertyService } from '../services/property.service.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../types/index.js';

export class PropertyController {
  static async list(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const properties = await PropertyService.listProperties(orgId);
      return ApiResponseHelper.success(res, properties);
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { id } = req.params;
      const property = await PropertyService.getProperty(id);
      return ApiResponseHelper.success(res, property);
    } catch (err) {
      next(err);
    }
  }

  static async create(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const property = await PropertyService.createProperty(orgId, req.body);
      return ApiResponseHelper.success(res, property, 'Property created successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  static async update(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const { id } = req.params;
      const property = await PropertyService.updateProperty(id, orgId, req.body);
      return ApiResponseHelper.success(res, property, 'Property updated successfully');
    } catch (err) {
      next(err);
    }
  }

  static async delete(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const { id } = req.params;
      await PropertyService.deleteProperty(id, orgId);
      return ApiResponseHelper.success(res, { id }, 'Property deleted successfully');
    } catch (err) {
      next(err);
    }
  }
}
