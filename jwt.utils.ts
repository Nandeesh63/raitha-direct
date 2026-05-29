import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { AppError } from './AppError';

export interface JWTPayload {
  farmerId: string;
  phone: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
  refreshTokenExpiresAt: Date;
}

const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

if (!JWT_SECRET || !JWT_REFRESH_SECRET) {
  throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be defined in environment');
}

export function generateTokenPair(payload: JWTPayload): TokenPair {
  const accessToken = jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
    issuer: 'raitha-direct',
    audience: 'raitha-direct-app',
  } as jwt.SignOptions);

  const refreshToken = uuidv4(); // Opaque token stored in DB

  const now = new Date();
  const accessTokenExpiresAt = new Date(now.getTime() + parseExpiry(JWT_EXPIRES_IN));
  const refreshTokenExpiresAt = new Date(now.getTime() + parseExpiry(JWT_REFRESH_EXPIRES_IN));

  return { accessToken, refreshToken, accessTokenExpiresAt, refreshTokenExpiresAt };
}

export function verifyAccessToken(token: string): JWTPayload {
  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      issuer: 'raitha-direct',
      audience: 'raitha-direct-app',
    }) as JWTPayload & jwt.JwtPayload;
    return { farmerId: decoded.farmerId, phone: decoded.phone };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError('Token expired', 401, 'TOKEN_EXPIRED');
    }
    throw new AppError('Invalid token', 401, 'INVALID_TOKEN');
  }
}

// Parse expiry string like "15m", "7d" to milliseconds
function parseExpiry(expiry: string): number {
  const unit = expiry.slice(-1);
  const value = parseInt(expiry.slice(0, -1));
  switch (unit) {
    case 's': return value * 1000;
    case 'm': return value * 60 * 1000;
    case 'h': return value * 60 * 60 * 1000;
    case 'd': return value * 24 * 60 * 60 * 1000;
    default:  return 15 * 60 * 1000; // 15 minutes default
  }
}
