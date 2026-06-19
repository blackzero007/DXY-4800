/**
 * User authentication API routes.
 * Handle user registration, login, logout, and user info.
 */
import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import { findUserByUsername, addUser, findUserById } from '../data/storage.js';
import { authMiddleware, generateToken, AuthRequest } from '../middleware/auth.js';
import { User, UserPublic, AuthResponse, RegisterRequest, LoginRequest, ApiResponse } from '../../shared/types.js';

const router = Router();

function generateUserId(): string {
  return `user-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

function generateAvatar(seed: string): string {
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;
}

/**
 * User Registration
 * POST /api/auth/register
 */
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password, confirmPassword, nickname } = req.body as RegisterRequest;

    if (!username || !password || !confirmPassword) {
      res.status(400).json({
        success: false,
        message: '请填写用户名和密码',
        data: null,
      });
      return;
    }

    if (password !== confirmPassword) {
      res.status(400).json({
        success: false,
        message: '两次输入的密码不一致',
        data: null,
      });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({
        success: false,
        message: '密码长度至少为6位',
        data: null,
      });
      return;
    }

    if (username.length < 3) {
      res.status(400).json({
        success: false,
        message: '用户名长度至少为3位',
        data: null,
      });
      return;
    }

    const existingUser = findUserByUsername(username);
    if (existingUser) {
      res.status(400).json({
        success: false,
        message: '用户名已存在',
        data: null,
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const displayName = nickname?.trim() || username;

    const newUser: User = {
      id: generateUserId(),
      username: username.trim(),
      password: hashedPassword,
      nickname: displayName,
      avatar: generateAvatar(username),
      createdAt: Date.now(),
    };

    addUser(newUser);

    const token = generateToken(newUser.id);
    const { password: _, ...userPublic } = newUser;

    const response: ApiResponse<AuthResponse> = {
      success: true,
      data: {
        token,
        user: userPublic,
      },
      message: '注册成功',
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: '注册失败，请稍后重试',
      data: null,
    });
  }
});

/**
 * User Login
 * POST /api/auth/login
 */
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body as LoginRequest;

    if (!username || !password) {
      res.status(400).json({
        success: false,
        message: '请填写用户名和密码',
        data: null,
      });
      return;
    }

    const user = findUserByUsername(username);
    if (!user) {
      res.status(401).json({
        success: false,
        message: '用户名或密码错误',
        data: null,
      });
      return;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: '用户名或密码错误',
        data: null,
      });
      return;
    }

    const token = generateToken(user.id);
    const { password: _, ...userPublic } = user;

    const response: ApiResponse<AuthResponse> = {
      success: true,
      data: {
        token,
        user: userPublic,
      },
      message: '登录成功',
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: '登录失败，请稍后重试',
      data: null,
    });
  }
});

/**
 * Get Current User Info
 * GET /api/auth/me
 */
router.get('/me', authMiddleware, (req: AuthRequest, res: Response): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: '未登录',
      data: null,
    });
    return;
  }

  const user = findUserById(req.user.id);
  if (!user) {
    res.status(404).json({
      success: false,
      message: '用户不存在',
      data: null,
    });
    return;
  }

  const { password: _, ...userPublic } = user;

  const response: ApiResponse<UserPublic> = {
    success: true,
    data: userPublic,
    message: '获取用户信息成功',
  };

  res.status(200).json(response);
});

/**
 * User Logout
 * POST /api/auth/logout
 */
router.post('/logout', (req: Request, res: Response): void => {
  const response: ApiResponse<null> = {
    success: true,
    data: null,
    message: '登出成功',
  };
  res.status(200).json(response);
});

export default router;
