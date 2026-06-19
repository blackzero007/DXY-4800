import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { findUserById } from '../data/storage.js';
import { UserPublic } from '../../shared/types.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export interface AuthRequest extends Request {
  user?: UserPublic;
}

export function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): string | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    return decoded.userId;
  } catch {
    return null;
  }
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      message: '未提供认证令牌',
      data: null,
    });
    return;
  }

  const token = authHeader.substring(7);
  const userId = verifyToken(token);

  if (!userId) {
    res.status(401).json({
      success: false,
      message: '认证令牌无效或已过期',
      data: null,
    });
    return;
  }

  const user = findUserById(userId);
  if (!user) {
    res.status(401).json({
      success: false,
      message: '用户不存在',
      data: null,
    });
    return;
  }

  const { password, ...userPublic } = user;
  req.user = userPublic;
  next();
}

export function optionalAuthMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = authHeader.substring(7);
  const userId = verifyToken(token);

  if (!userId) {
    next();
    return;
  }

  const user = findUserById(userId);
  if (!user) {
    next();
    return;
  }

  const { password, ...userPublic } = user;
  req.user = userPublic;
  next();
}
