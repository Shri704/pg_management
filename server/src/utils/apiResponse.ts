import { Response } from 'express';
import { ApiResponse } from '../types/index.js';

export class ApiResponseHelper {
  static success<T>(res: Response, data: T, message?: string, statusCode: number = 200) {
    const payload: ApiResponse<T> = {
      success: true,
      message,
      data,
    };
    return res.status(statusCode).json(payload);
  }

  static error(
    res: Response,
    message: string,
    statusCode: number = 500,
    code: string = 'SERVER_ERROR',
    details?: any
  ) {
    const payload: ApiResponse = {
      success: false,
      error: {
        code,
        message,
        details,
      },
    };
    return res.status(statusCode).json(payload);
  }

  static badRequest(res: Response, message: string = 'Bad request', details?: any) {
    return this.error(res, message, 400, 'BAD_REQUEST', details);
  }

  static unauthorized(res: Response, message: string = 'Unauthorized access') {
    return this.error(res, message, 401, 'UNAUTHORIZED');
  }

  static forbidden(res: Response, message: string = 'Forbidden resource') {
    return this.error(res, message, 403, 'FORBIDDEN');
  }

  static notFound(res: Response, message: string = 'Resource not found') {
    return this.error(res, message, 404, 'NOT_FOUND');
  }
}
