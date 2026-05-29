import { Router } from 'express';
import {
  listCrops, getMyCrops, getCropById,
  createCrop, updateCrop, deleteCrop,
} from '../controllers/crop.controller';
import { authenticate } from '../middleware/authenticate';
import { uploadCropImage } from '../config/cloudinary';
import {
  createCropValidators, updateCropValidators,
  idParamValidator, paginationValidators, validate,
} from '../middleware/validators';

export const cropRouter = Router();

// GET /api/crops — public listing
cropRouter.get('/', paginationValidators, validate, listCrops);

// GET /api/crops/my — own crops (auth required, MUST be before /:id)
cropRouter.get('/my', authenticate, paginationValidators, validate, getMyCrops);

// GET /api/crops/:id — single crop (public)
cropRouter.get('/:id', idParamValidator, validate, getCropById);

// POST /api/crops — create (auth required)
cropRouter.post('/',
  authenticate,
  uploadCropImage.single('image'),
  createCropValidators,
  validate,
  createCrop
);

// PUT /api/crops/:id — update (auth + owner)
cropRouter.put('/:id',
  authenticate,
  uploadCropImage.single('image'),
  idParamValidator,
  updateCropValidators,
  validate,
  updateCrop
);

// DELETE /api/crops/:id — delete (auth + owner)
cropRouter.delete('/:id',
  authenticate,
  idParamValidator,
  validate,
  deleteCrop
);
