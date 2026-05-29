import { Router } from 'express';
import {
  sendOTP, verifyOTP, refreshToken, logout, otpRateLimit,
} from '../controllers/auth.controller';
import {
  sendOTPValidators, verifyOTPValidators, validate,
} from '../middleware/validators';

export const authRouter = Router();

// POST /api/auth/send-otp
authRouter.post('/send-otp',
  otpRateLimit,
  sendOTPValidators,
  validate,
  sendOTP
);

// POST /api/auth/verify-otp
authRouter.post('/verify-otp',
  verifyOTPValidators,
  validate,
  verifyOTP
);

// POST /api/auth/refresh
authRouter.post('/refresh', refreshToken);

// POST /api/auth/logout
authRouter.post('/logout', logout);
