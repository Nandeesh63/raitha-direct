import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { generateOTP, getOTPExpiry, isOTPExpired, normalizePhone } from '../utils/otp.utils';
import { generateTokenPair } from '../utils/jwt.utils';
import { sendOTPSMS } from '../utils/sms.service';
import { AppError, Errors } from '../utils/AppError';
import rateLimit from 'express-rate-limit';

// Stricter rate limit for OTP sending
export const otpRateLimit = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: parseInt(process.env.OTP_RATE_LIMIT_MAX || '5'),
  keyGenerator: (req) => req.body.phone || req.ip || 'unknown',
  message: { success: false, message: 'Too many OTP requests. Please wait 10 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Send OTP ────────────────────────────────────────────────
export async function sendOTP(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rawPhone: string = req.body.phone;
    const phone = normalizePhone(rawPhone);

    // Invalidate any existing unused OTPs for this phone
    await prisma.oTP.updateMany({
      where: { phone, isUsed: false },
      data: { isUsed: true },
    });

    // Generate new OTP
    const code = generateOTP();
    const expiresAt = getOTPExpiry();

    // Find existing farmer (if any) to associate OTP
    const farmer = await prisma.farmer.findUnique({ where: { phone } });

    await prisma.oTP.create({
      data: {
        phone,
        code,
        expiresAt,
        farmerId: farmer?.id,
      },
    });

    // Send SMS
    await sendOTPSMS(phone, code);

    res.status(200).json({
      success: true,
      message: `OTP sent to ${phone}`,
      data: {
        phone,
        isNewUser: !farmer,
        expiresAt,
        // In dev, return OTP in response for easy testing
        ...(process.env.NODE_ENV === 'development' && { devOtp: code }),
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── Verify OTP ──────────────────────────────────────────────
export async function verifyOTP(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rawPhone: string = req.body.phone;
    const inputCode: string = req.body.otp;
    const phone = normalizePhone(rawPhone);

    // Find latest unused OTP for this phone
    const otpRecord = await prisma.oTP.findFirst({
      where: { phone, isUsed: false },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      throw new AppError('No OTP found. Please request a new one.', 400, 'OTP_NOT_FOUND');
    }

    // Increment attempts
    await prisma.oTP.update({
      where: { id: otpRecord.id },
      data: { attempts: { increment: 1 } },
    });

    // Max attempts check (5)
    if (otpRecord.attempts >= 5) {
      await prisma.oTP.update({ where: { id: otpRecord.id }, data: { isUsed: true } });
      throw new AppError('Too many failed attempts. Please request a new OTP.', 429, 'OTP_MAX_ATTEMPTS');
    }

    // Expiry check
    if (isOTPExpired(otpRecord.expiresAt)) {
      throw new AppError('OTP has expired. Please request a new one.', 400, 'OTP_EXPIRED');
    }

    // Code check
    if (otpRecord.code !== inputCode) {
      throw new AppError('Invalid OTP. Please try again.', 400, 'OTP_INVALID');
    }

    // Mark OTP as used
    await prisma.oTP.update({ where: { id: otpRecord.id }, data: { isUsed: true } });

    // Upsert farmer (create on first login)
    const farmer = await prisma.farmer.upsert({
      where: { phone },
      update: { isVerified: true },
      create: { phone, isVerified: true },
    });

    // Generate tokens
    const tokens = generateTokenPair({ farmerId: farmer.id, phone: farmer.phone });

    // Store refresh token in DB
    await prisma.refreshToken.create({
      data: {
        token: tokens.refreshToken,
        farmerId: farmer.id,
        expiresAt: tokens.refreshTokenExpiresAt,
        userAgent: req.headers['user-agent'],
        ip: req.ip,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        farmer: {
          id: farmer.id,
          phone: farmer.phone,
          name: farmer.name,
          village: farmer.village,
          district: farmer.district,
          state: farmer.state,
          isVerified: farmer.isVerified,
          profileComplete: !!(farmer.name && farmer.village),
        },
        tokens: {
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresAt: tokens.accessTokenExpiresAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── Refresh Token ───────────────────────────────────────────
export async function refreshToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      throw Errors.badRequest('Refresh token is required');
    }

    const storedToken = await prisma.refreshToken.findUnique({
      where: { token },
      include: { farmer: true },
    });

    if (!storedToken) {
      throw Errors.unauthorized('Invalid refresh token');
    }

    if (storedToken.isRevoked) {
      throw Errors.unauthorized('Refresh token has been revoked');
    }

    if (new Date() > storedToken.expiresAt) {
      throw Errors.unauthorized('Refresh token has expired');
    }

    if (!storedToken.farmer.isActive) {
      throw Errors.forbidden('Account is deactivated');
    }

    // Rotate refresh token (revoke old, issue new)
    await prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { isRevoked: true },
    });

    const tokens = generateTokenPair({
      farmerId: storedToken.farmer.id,
      phone: storedToken.farmer.phone,
    });

    await prisma.refreshToken.create({
      data: {
        token: tokens.refreshToken,
        farmerId: storedToken.farmer.id,
        expiresAt: tokens.refreshTokenExpiresAt,
        userAgent: req.headers['user-agent'],
        ip: req.ip,
      },
    });

    res.json({
      success: true,
      data: {
        tokens: {
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresAt: tokens.accessTokenExpiresAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── Logout ──────────────────────────────────────────────────
export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { refreshToken: token } = req.body;

    if (token) {
      await prisma.refreshToken.updateMany({
        where: { token },
        data: { isRevoked: true },
      });
    }

    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
}
