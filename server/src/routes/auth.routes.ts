import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { z } from 'zod';

export const authRouter = Router();

const registerOwnerSchema = z.object({
  phone: z.string().min(10, 'Mobile number must be at least 10 digits'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  full_name: z.string().min(2, 'Full name must be at least 2 characters'),
  org_name: z.string().min(2, 'PG / Organization name must be at least 2 characters'),
});

const registerStudentSchema = z.object({
  phone: z.string().min(10, 'Mobile number must be at least 10 digits'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  full_name: z.string().min(2, 'Full name must be at least 2 characters'),
  property_id: z.string().optional(),
});

const loginSchema = z.object({
  phone: z.string().min(10, 'Please enter a valid 10-digit mobile number'),
  password: z.string().min(1, 'Please enter your password'),
});

const linkStudentSchema = z.object({
  phone: z.string().min(10),
  full_name: z.string().min(2),
});

const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Please enter your current password'),
  new_password: z.string().min(6, 'New password must be at least 6 characters'),
});

// Authentication endpoints
authRouter.post('/register-owner', validateBody(registerOwnerSchema), AuthController.registerOwner);
authRouter.post('/register-student', validateBody(registerStudentSchema), AuthController.registerStudent);
authRouter.post('/login', validateBody(loginSchema), AuthController.login);
authRouter.post(
  '/reset-resident-password',
  authMiddleware,
  requireRole('owner', 'super_admin'),
  AuthController.resetResidentPassword
);
authRouter.post('/link-student', authMiddleware, validateBody(linkStudentSchema), AuthController.linkStudentProfile);
authRouter.get('/me', authMiddleware, AuthController.getMe);
authRouter.post('/change-password', authMiddleware, validateBody(changePasswordSchema), AuthController.changePassword);

// SuperAdmin Owner Approval & All Users Management endpoints
authRouter.get('/owners', authMiddleware, requireRole('super_admin'), AuthController.listOwners);
authRouter.post('/owners/:id/approve', authMiddleware, requireRole('super_admin'), AuthController.approveOwner);
authRouter.post('/owners/:id/reject', authMiddleware, requireRole('super_admin'), AuthController.rejectOwner);
authRouter.post('/owners/:id/suspend', authMiddleware, requireRole('super_admin'), AuthController.suspendOwner);
authRouter.post('/owners/:id/reactivate', authMiddleware, requireRole('super_admin'), AuthController.reactivateOwner);
authRouter.delete('/owners/:id', authMiddleware, requireRole('super_admin'), AuthController.deleteOwner);

// SuperAdmin All Users (Owners + Students) & Hard Delete endpoints
authRouter.get('/users', authMiddleware, requireRole('super_admin'), AuthController.listAllUsers);
authRouter.delete('/users/:id', authMiddleware, requireRole('super_admin'), AuthController.hardDeleteUser);
