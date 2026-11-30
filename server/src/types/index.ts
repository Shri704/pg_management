import { Request } from 'express';

export type UserRole = 'super_admin' | 'owner' | 'manager' | 'tenant';

export interface AuthUser {
  id: string;
  email?: string;
  phone?: string;
  role: UserRole;
  orgId?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}
