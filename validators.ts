import { Request, Response, NextFunction } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { AppError } from '../utils/AppError';

// Run validators and return 400 if any fail
export function validate(req: Request, _res: Response, next: NextFunction): void {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => e.msg).join(', ');
    return next(new AppError(messages, 400, 'VALIDATION_ERROR'));
  }
  next();
}

// ─── Auth Validators ─────────────────────────────────────────
export const sendOTPValidators = [
  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^(\+91)?[6-9]\d{9}$/).withMessage('Enter a valid Indian mobile number'),
];

export const verifyOTPValidators = [
  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^(\+91)?[6-9]\d{9}$/).withMessage('Enter a valid Indian mobile number'),
  body('otp')
    .trim()
    .notEmpty().withMessage('OTP is required')
    .isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits')
    .isNumeric().withMessage('OTP must contain only digits'),
];

// ─── Crop Validators ─────────────────────────────────────────
export const createCropValidators = [
  body('name')
    .trim()
    .notEmpty().withMessage('Crop name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Crop name must be 2–100 characters'),
  body('quantity')
    .notEmpty().withMessage('Quantity is required')
    .isFloat({ min: 0.1 }).withMessage('Quantity must be a positive number (kg)'),
  body('pricePerKg')
    .notEmpty().withMessage('Price per kg is required')
    .isFloat({ min: 0.01 }).withMessage('Price must be a positive number'),
  body('qualityGrade')
    .notEmpty().withMessage('Quality grade is required')
    .isIn(['A+', 'A', 'B', 'C']).withMessage('Quality grade must be A+, A, B, or C'),
  body('harvestDate')
    .notEmpty().withMessage('Harvest date is required')
    .isISO8601().withMessage('Harvest date must be a valid ISO 8601 date'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Description must be under 500 characters'),
];

export const updateCropValidators = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Crop name must be 2–100 characters'),
  body('quantity')
    .optional()
    .isFloat({ min: 0.1 }).withMessage('Quantity must be positive'),
  body('pricePerKg')
    .optional()
    .isFloat({ min: 0.01 }).withMessage('Price must be positive'),
  body('qualityGrade')
    .optional()
    .isIn(['A+', 'A', 'B', 'C']).withMessage('Quality grade must be A+, A, B, or C'),
  body('harvestDate')
    .optional()
    .isISO8601().withMessage('Harvest date must be a valid date'),
  body('status')
    .optional()
    .isIn(['AVAILABLE', 'SOLD', 'EXPIRED']).withMessage('Invalid status'),
];

// ─── Farmer Profile Validators ───────────────────────────────
export const updateProfileValidators = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters'),
  body('village')
    .optional()
    .trim()
    .isLength({ max: 100 }),
  body('district')
    .optional()
    .trim()
    .isLength({ max: 100 }),
  body('state')
    .optional()
    .trim()
    .isLength({ max: 100 }),
  body('pincode')
    .optional()
    .matches(/^\d{6}$/).withMessage('Pincode must be 6 digits'),
];

// ─── Param / Query Validators ────────────────────────────────
export const idParamValidator = [
  param('id')
    .notEmpty().withMessage('ID is required')
    .isLength({ min: 1 }).withMessage('Invalid ID format'),
];

export const paginationValidators = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
    .toInt(),
];
