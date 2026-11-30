import { apiRequest } from '../lib/api';

export type UserRole = 'super_admin' | 'owner' | 'tenant';

export interface AuthUser {
  id: string;
  phone: string;
  full_name: string;
  role: UserRole;
  orgId?: string;
  orgName?: string;
  propertyId?: string;
  status?: 'active' | 'pending_approval' | 'rejected';
}

export interface LoginResponse {
  access_token?: string;
  token_type?: string;
  user: AuthUser;
  status?: string;
  message?: string;
}

export const authService = {
  async login(phone: string, password: string): Promise<LoginResponse> {
    const data = await apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, password }),
    });

    if (data.access_token) {
      localStorage.setItem('auth_token', data.access_token);
      localStorage.setItem('auth_user', JSON.stringify(data.user));
    }

    return data;
  },

  async registerOwner(
    phone: string,
    password: string,
    fullName: string,
    orgName: string
  ): Promise<LoginResponse> {
    const data = await apiRequest<LoginResponse>('/auth/register-owner', {
      method: 'POST',
      body: JSON.stringify({
        phone,
        password,
        full_name: fullName,
        org_name: orgName,
      }),
    });

    if (data.access_token && data.user?.status === 'active') {
      localStorage.setItem('auth_token', data.access_token);
      localStorage.setItem('auth_user', JSON.stringify(data.user));
    }

    return data;
  },

  async registerStudent(
    phone: string,
    password: string,
    fullName: string,
    propertyId?: string
  ): Promise<LoginResponse> {
    const data = await apiRequest<LoginResponse>('/auth/register-student', {
      method: 'POST',
      body: JSON.stringify({
        phone,
        password,
        full_name: fullName,
        property_id: propertyId,
      }),
    });

    if (data.access_token) {
      localStorage.setItem('auth_token', data.access_token);
      localStorage.setItem('auth_user', JSON.stringify(data.user));
    }

    return data;
  },

  getCurrentUser(): AuthUser | null {
    try {
      const stored = localStorage.getItem('auth_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  getToken(): string | null {
    return localStorage.getItem('auth_token');
  },

  logout(): void {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
  },

  getRedirectPathForRole(role: UserRole): string {
    switch (role) {
      case 'super_admin':
        return '/admin';
      case 'owner':
        return '/owner/dashboard';
      case 'tenant':
      default:
        return '/student/dashboard';
    }
  },
};
