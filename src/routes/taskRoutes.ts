// src/routes/taskRoutes.ts
import { Router } from 'express';
import { authMiddleware } from '../middleware/auth'; // match your exported middleware name
import { adminMiddleware } from '../middleware/admin';
import { getAllTasksAdmin, toggleDisableTask } from '../controllers/taskController';
import {
  getMyTasks,
  createTask,
  updateTask,
  toggleTaskStatus,
} from '../controllers/taskController';

export const taskRoutes = Router();

taskRoutes.use(authMiddleware);


taskRoutes.get('/', getMyTasks);
taskRoutes.post('/', createTask);
taskRoutes.patch('/:id', updateTask);
taskRoutes.patch('/:id/toggle', toggleTaskStatus);

// Admin task routes
taskRoutes.get('/admin/all', adminMiddleware, getAllTasksAdmin);
taskRoutes.patch('/admin/:id/toggle-disable', adminMiddleware, toggleDisableTask);


