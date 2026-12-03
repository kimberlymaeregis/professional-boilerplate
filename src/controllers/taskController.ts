// src/controllers/taskController.ts
import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../config/data-source';
import { Task, TaskPriority, TaskStatus } from '../entities/Task';
import { UserRole } from '../entities/User';

const taskRepo = () => AppDataSource.getRepository(Task);

export const getMyTasks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { status, priority, search } = req.query;

    const qb = taskRepo()
      .createQueryBuilder('task')
      .where('task.userId = :userId', { userId })
      .andWhere('task.isDisabled = :isDisabled', { isDisabled: false })
      .orderBy('task.createdAt', 'DESC');

    if (status && Object.values(TaskStatus).includes(status as TaskStatus)) {
      qb.andWhere('task.status = :status', { status });
    }
    if (priority && Object.values(TaskPriority).includes(priority as TaskPriority)) {
      qb.andWhere('task.priority = :priority', { priority });
    }
    if (typeof search === 'string' && search.trim()) {
      qb.andWhere('(task.title LIKE :q OR task.description LIKE :q)', {
        q: `%${search.trim()}%`,
      });
    }

    const tasks = await qb.getMany();
    res.json(tasks);
  } catch (err) {
    next(err);
  }
};

export const getAllTasksAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, priority, userId, state, search } = req.query;

    const qb = taskRepo()
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.user', 'user')
      .orderBy('task.createdAt', 'DESC');

    if (status && Object.values(TaskStatus).includes(status as TaskStatus)) {
      qb.andWhere('task.status = :status', { status });
    }
    if (priority && Object.values(TaskPriority).includes(priority as TaskPriority)) {
      qb.andWhere('task.priority = :priority', { priority });
    }
    if (userId) {
      qb.andWhere('task.userId = :userId', { userId: Number(userId) });
    }
    if (state === 'active') {
      qb.andWhere('task.isDisabled = :isDisabled', { isDisabled: false });
    } else if (state === 'disabled') {
      qb.andWhere('task.isDisabled = :isDisabled', { isDisabled: true });
    }
    if (typeof search === 'string' && search.trim()) {
      qb.andWhere('(task.title LIKE :q OR task.description LIKE :q)', {
        q: `%${search.trim()}%`,
      });
    }

    const tasks = await qb.getMany();
    res.json(tasks);
  } catch (err) {
    next(err);
  }
};

export const createTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const targetUserId =
      req.user!.role === UserRole.ADMIN && req.body.userId
        ? Number(req.body.userId)
        : req.user!.userId;

    const { title, description, priority, dueDate } = req.body;

    if (!title || typeof title !== 'string' || title.trim().length < 2 || title.trim().length > 140) {
      return res.status(400).json({ message: 'Title is required (2–140 characters)' });
    }

    const task = taskRepo().create({
      title: title.trim(),
      description: typeof description === 'string' && description.trim() ? description.trim() : null,
      priority: Object.values(TaskPriority).includes(priority) ? priority : TaskPriority.MEDIUM,
      dueDate: dueDate || null,
      status: TaskStatus.PENDING,
      userId: targetUserId,
    });

    const saved = await taskRepo().save(task);
    const fullTask = await taskRepo().findOne({
      where: { id: saved.id },
      relations: { user: true },
    });
    res.status(201).json(fullTask ?? saved);
  } catch (err) {
    next(err);
  }
};

export const updateTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const taskId = Number(req.params.id);
    const isAdmin = req.user!.role === UserRole.ADMIN;
    const { title, description, priority, dueDate, userId } = req.body;

    const task = await taskRepo().findOne({
      where: isAdmin
        ? { id: taskId }
        : { id: taskId, userId: req.user!.userId, isDisabled: false },
    });
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (title !== undefined) {
      if (typeof title !== 'string' || title.trim().length < 2 || title.trim().length > 140) {
        return res.status(400).json({ message: 'Title is required (2–140 characters)' });
      }
      task.title = title.trim();
    }
    if (description !== undefined) {
      task.description = typeof description === 'string' && description.trim() ? description.trim() : null;
    }
    if (priority !== undefined && Object.values(TaskPriority).includes(priority)) {
      task.priority = priority;
    }
    if (dueDate !== undefined) {
      task.dueDate = dueDate || null;
    }
    if (isAdmin && userId) {
      task.userId = Number(userId);
    }

    const updated = await taskRepo().save(task);
    const fullTask = await taskRepo().findOne({
      where: { id: updated.id },
      relations: { user: true },
    });
    res.json(fullTask ?? updated);
  } catch (err) {
    next(err);
  }
};

export const toggleTaskStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const taskId = Number(req.params.id);
    const isAdmin = req.user!.role === UserRole.ADMIN;

    const task = await taskRepo().findOne({
      where: isAdmin
        ? { id: taskId }
        : { id: taskId, userId: req.user!.userId, isDisabled: false },
      relations: { user: true },
    });
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    task.status = task.status === TaskStatus.PENDING ? TaskStatus.DONE : TaskStatus.PENDING;
    const updated = await taskRepo().save(task);
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const toggleDisableTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const taskId = Number(req.params.id);
    const task = await taskRepo().findOne({
      where: { id: taskId },
      relations: { user: true },
    });
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    task.isDisabled = !task.isDisabled;
    const updated = await taskRepo().save(task);
    res.json(updated);
  } catch (err) {
    next(err);
  }
};
