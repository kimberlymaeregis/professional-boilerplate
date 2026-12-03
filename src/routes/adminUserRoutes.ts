// src/routes/adminUserRoutes.ts
import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { adminMiddleware } from '../middleware/admin';
import {
  getAllUsers,
  createUserByAdmin,
  updateUserRole,
  toggleUserActive,
} from '../controllers/adminUserController';

export const adminUserRoutes = Router();

adminUserRoutes.use(authMiddleware, adminMiddleware);

adminUserRoutes.get('/', getAllUsers);
adminUserRoutes.post('/', createUserByAdmin);
adminUserRoutes.patch('/:id/role', updateUserRole);
adminUserRoutes.patch('/:id/toggle-active', toggleUserActive);
