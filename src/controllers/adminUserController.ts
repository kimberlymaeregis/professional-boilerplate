// src/controllers/adminUserController.ts
import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import { AppDataSource } from '../config/data-source';
import { User, UserRole } from '../entities/User';

const userRepo = () => AppDataSource.getRepository(User);

export const getAllUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await userRepo().find({
    select: {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  isVerified: true,
  age: true,
  createdAt: true,
},
    });
    res.json(users);
  } catch (err) {
    next(err);
  }
};

export const createUserByAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password, role, age } = req.body;

    if (!name || !email || !password || password.length < 8) {
      return res.status(400).json({ message: 'Name, email, and 8+ char password are required' });
    }

    const existing = await userRepo().findOne({ where: { email: email.trim().toLowerCase() } });
    if (existing) {
      return res.status(409).json({ message: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = userRepo().create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      role: role === UserRole.ADMIN ? UserRole.ADMIN : UserRole.USER,
      age: age ? Number(age) : undefined,
      isActive: true,
      isVerified: true, // Admin-created users are auto-verified
    });

    const saved = await userRepo().save(user);
    res.status(201).json({
      id: saved.id,
      name: saved.name,
      email: saved.email,
      role: saved.role,
      isActive: saved.isActive,
      isVerified: saved.isVerified,
      createdAt: saved.createdAt,
    });
  } catch (err) {
    next(err);
  }
};

export const updateUserRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const targetId = Number(req.params.id);
    if (targetId === req.user!.userId) {
      return res.status(400).json({ message: 'Cannot change your own role' });
    }

    const { role } = req.body;
    if (!Object.values(UserRole).includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const user = await userRepo().findOne({ where: { id: targetId } });
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.role = role;
    await userRepo().save(user);
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive });
  } catch (err) {
    next(err);
  }
};

export const toggleUserActive = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const targetId = Number(req.params.id);
    if (targetId === req.user!.userId) {
      return res.status(400).json({ message: 'Cannot disable your own account' });
    }

    const user = await userRepo().findOne({ where: { id: targetId } });
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.isActive = !user.isActive;
    await userRepo().save(user);
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive });
  } catch (err) {
    next(err);
  }
};
