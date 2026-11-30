import { Router } from 'express';
import { PropertyController } from '../controllers/property.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { z } from 'zod';

export const propertyRouter = Router();

const createPropertySchema = z.object({
  name: z.string().min(2),
  address: z.string().min(5),
  city: z.string().min(2),
  state: z.string().min(2),
  pincode: z.string().min(4),
  contact_number: z.string().optional(),
  email: z.string().email().optional(),
  rules: z.array(z.string()).optional(),
  amenities: z.array(z.string()).optional(),
  property_type: z.enum(['male', 'female', 'unisex']).default('unisex'),
});

propertyRouter.use(authMiddleware);

propertyRouter.get('/', PropertyController.list);
propertyRouter.get('/:id', PropertyController.getById);
propertyRouter.post('/', requireRole('owner', 'manager'), validateBody(createPropertySchema), PropertyController.create);
propertyRouter.put('/:id', requireRole('owner', 'manager'), PropertyController.update);
propertyRouter.delete('/:id', requireRole('owner'), PropertyController.delete);
