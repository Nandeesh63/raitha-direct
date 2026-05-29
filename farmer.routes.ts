import { Router } from 'express';
import { getProfile, updateProfile, getFarmerById } from '../controllers/farmer.controller';
import { authenticate } from '../middleware/authenticate';
import { uploadCropImage } from '../config/cloudinary';
import { updateProfileValidators, idParamValidator, validate } from '../middleware/validators';

export const farmerRouter = Router();

// GET /api/farmers/profile — own profile (auth)
farmerRouter.get('/profile', authenticate, getProfile);

// PUT /api/farmers/profile — update own profile (auth)
farmerRouter.put('/profile',
  authenticate,
  uploadCropImage.single('profileImage'),
  updateProfileValidators,
  validate,
  updateProfile
);

// GET /api/farmers/:id — public farmer profile
farmerRouter.get('/:id', idParamValidator, validate, getFarmerById);
