import { Router } from 'express';
import { CheckinController } from '../controllers/checkin.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { z } from 'zod';

export const checkinRouter = Router();

const checkinSubmissionSchema = z.object({
  property_id: z.string().min(1, 'Property ID is required'),
  full_name: z.string().min(2, 'Full name must be at least 2 characters'),
  phone: z.string().min(10, 'Mobile number must be at least 10 digits'),
  alternate_phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  gender: z.string().optional(),
  date_of_birth: z.string().optional(),
  purpose_of_stay: z.string().min(2),
  purpose_details: z.string().optional(),
  stay_duration_months: z.number().int().positive().optional(),
  expected_move_in: z.string().optional(),
  preferred_room_type: z.string().optional(),
  id_proof_type: z.string().optional(),
  id_proof_number: z.string().optional(),
  id_proof_url: z.string().optional(),
  photo_url: z.string().optional(),
  emergency_contact_name: z.string().optional(),
  emergency_contact_phone: z.string().optional(),
  emergency_contact_relation: z.string().optional(),
  permanent_address: z.string().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  notes: z.string().optional(),
  custom_fields: z.record(z.string()).optional(),
});

const admitStudentSchema = z.object({
  bed_id: z.string().optional(),
  room_number: z.string().optional(),
  bed_label: z.string().optional(),
  phone: z.string().optional(),
  full_name: z.string().optional(),
  monthly_rent: z.number().nonnegative().optional(),
  deposit: z.number().nonnegative().optional(),
});

// PUBLIC ROUTES (No login required - student scans wall QR code)
checkinRouter.get('/public/:propertyId', CheckinController.getPublicProperty);
checkinRouter.post('/public/submit', validateBody(checkinSubmissionSchema), CheckinController.submitCheckin);

// OWNER / MANAGER PROTECTED ROUTES
checkinRouter.get('/', authMiddleware, requireRole('owner', 'manager', 'super_admin'), CheckinController.list);
checkinRouter.put('/form-config/:propertyId', authMiddleware, requireRole('owner', 'manager', 'super_admin'), CheckinController.saveFormConfig);
checkinRouter.post('/:id/admit', authMiddleware, requireRole('owner', 'manager', 'super_admin'), validateBody(admitStudentSchema), CheckinController.admit);
