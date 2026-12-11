import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { AppDataSource } from '../config/data-source';
import { User, UserRole } from '../entities/User';
import { UnauthorizedError } from '../utils/errors';
import { config } from '../config/env';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthService');
const userRepository = AppDataSource.getRepository(User);

interface LoginInput {
  email: string;
  password: string;
}

interface TokenPayload {
  userId: number;
  email: string;
  role: UserRole;
}

interface AuthResponse {
  token: string;
  user: {
    id: number;
    email: string;
    name: string;
    age?: number | null;
    gender?: string | null;
    phonenumber?: string | null;
    role: UserRole;
    createdAt: Date;
  };
}

export class AuthService {
  static async login(input: LoginInput): Promise<AuthResponse> {
    const { email, password } = input;

    // 1. Find user by email (include password & role)
    const user = await userRepository.findOne({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        age: true,
        gender: true,
        phonenumber: true,
        password: true,
        role: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
      },
    });

    if (!user) {
      logger.warn('Login attempt with non-existent email', { email });
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!user.isVerified) {
      logger.warn('Login attempt for unverified account', { email });
      throw new UnauthorizedError(
        'Please verify your email address before logging in. Check your inbox for the verification link.'
      );
    }

    // 2. Check if user is active
    if (!user.isActive) {
      logger.warn('Login attempt for inactive account', { email });
      throw new UnauthorizedError('Account is deactivated');
    }

    // 3. Compare passwords with bcrypt
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      logger.warn('Login attempt with wrong password', { email });
      throw new UnauthorizedError('Invalid email or password');
    }

    // 4. Generate JWT token
    const tokenPayload: TokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const token = jwt.sign(tokenPayload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });

    logger.info('User logged in successfully', { userId: user.id, email });

    // 5. Return token and user data (without password)
    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        age: user.age,
        gender: user.gender,
        phonenumber: user.phonenumber,
        role: user.role,
        createdAt: user.createdAt,
      },
    };
  }

  static async verifyToken(token: string): Promise<TokenPayload> {
    try {
      const decoded = jwt.verify(token, config.jwt.secret) as TokenPayload;
      return decoded;
    } catch (error) {
      const jwtError = error as { name?: string };

      if (jwtError.name === 'TokenExpiredError') {
        throw new UnauthorizedError('Token has expired');
      }
      if (jwtError.name === 'JsonWebTokenError') {
        throw new UnauthorizedError('Invalid token');
      }
      throw new UnauthorizedError('Authentication failed');
    }
  }

  static async getUserFromToken(token: string): Promise<User> {
    const decoded = await this.verifyToken(token);

    const user = await userRepository.findOne({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
        age: true,
        gender: true,
        phonenumber: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    if (!user.isActive) {
      throw new UnauthorizedError('Account is deactivated');
    }

    return user;
  }
}
