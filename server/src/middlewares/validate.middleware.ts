import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ApiResponseHelper } from '../utils/apiResponse.js';

export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): any => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return ApiResponseHelper.badRequest(res, 'Validation error', error.errors);
      }
      return ApiResponseHelper.badRequest(res, 'Invalid request data');
    }
  };
}

export function validateQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): any => {
    try {
      req.query = schema.parse(req.query);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return ApiResponseHelper.badRequest(res, 'Invalid query parameters', error.errors);
      }
      return ApiResponseHelper.badRequest(res, 'Invalid query parameters');
    }
  };
}
