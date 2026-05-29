import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt.utils';
import { prisma } from '../config/database';
import { AppError } from '../utils/AppError';
import { Farmer } from '@prisma/client';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      farmer?: Farmer;
      farmerId?: string;
    }
  }
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      throw new AppError('Authorization header missing or malformed', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.split(' ')[1];
    const payload = verifyAccessToken(token);

    // Verify farmer still exists and is active
    const farmer = await prisma.farmer.findUnique({
      where: { id: payload.farmerId },
    });

    if (!farmer) {
      throw new AppError('Farmer account not found', 401, 'UNAUTHORIZED');
    }

    if (!farmer.isActive) {
      throw new AppError('Farmer account is deactivated', 403, 'FORBIDDEN');
    }

    req.farmer = farmer;
    req.farmerId = farmer.id;

    next();
  } catch (error) {
    next(error);
  }
}

// Optional auth — doesn't fail if no token, just doesn't populate req.farmer
export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return next();
    }
    const token = authHeader.split(' ')[1];
    const payload = verifyAccessToken(token);
    const farmer = await prisma.farmer.findUnique({ where: { id: payload.farmerId } });
    if (farmer?.isActive) {
      req.farmer = farmer;
      req.farmerId = farmer.id;
    }
  } catch {
    // Silently ignore auth errors for optional auth
  }
  next();
}
