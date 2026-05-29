import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { deleteCloudinaryImage } from '../config/cloudinary';
import { Errors, AppError } from '../utils/AppError';
import { QualityGrade, CropStatus } from '@prisma/client';

// Grade mapping from user-friendly to Prisma enum
const GRADE_MAP: Record<string, QualityGrade> = {
  'A+': QualityGrade.A_PLUS,
  'A':  QualityGrade.A,
  'B':  QualityGrade.B,
  'C':  QualityGrade.C,
};

const GRADE_DISPLAY: Record<string, string> = {
  [QualityGrade.A_PLUS]: 'A+',
  [QualityGrade.A]:      'A',
  [QualityGrade.B]:      'B',
  [QualityGrade.C]:      'C',
};

function formatCrop(crop: any) {
  return {
    ...crop,
    qualityGrade: GRADE_DISPLAY[crop.qualityGrade] ?? crop.qualityGrade,
    quantity: Number(crop.quantity),
    pricePerKg: Number(crop.pricePerKg),
  };
}

// ─── GET /crops — Public listing with filters + pagination ───
export async function listCrops(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const page  = Math.max(1, parseInt(req.query.page  as string) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 20));
    const skip  = (page - 1) * limit;

    const { name, state, district, grade, status, farmerId } = req.query;

    const where: any = { isActive: true };

    if (name)     where.name     = { contains: String(name), mode: 'insensitive' };
    if (state)    where.state    = { equals: String(state),  mode: 'insensitive' };
    if (district) where.district = { equals: String(district), mode: 'insensitive' };
    if (farmerId) where.farmerId = String(farmerId);
    if (status)   where.status   = String(status).toUpperCase() as CropStatus;
    if (grade && GRADE_MAP[String(grade)]) {
      where.qualityGrade = GRADE_MAP[String(grade)];
    }

    const [crops, total] = await Promise.all([
      prisma.crop.findMany({
        where,
        include: {
          farmer: {
            select: { id: true, name: true, village: true, district: true, state: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.crop.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        crops: crops.map(formatCrop),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page * limit < total,
          hasPrev: page > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── GET /crops/my — Farmer's own crops ─────────────────────
export async function getMyCrops(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const farmerId = req.farmerId!;
    const page  = Math.max(1, parseInt(req.query.page  as string) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 20));
    const skip  = (page - 1) * limit;

    const [crops, total] = await Promise.all([
      prisma.crop.findMany({
        where: { farmerId, isActive: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.crop.count({ where: { farmerId, isActive: true } }),
    ]);

    res.json({
      success: true,
      data: {
        crops: crops.map(formatCrop),
        pagination: {
          page, limit, total,
          totalPages: Math.ceil(total / limit),
          hasNext: page * limit < total,
          hasPrev: page > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── GET /crops/:id — Single crop ───────────────────────────
export async function getCropById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const crop = await prisma.crop.findFirst({
      where: { id: req.params.id, isActive: true },
      include: {
        farmer: {
          select: { id: true, name: true, phone: true, village: true, district: true, state: true, profileImage: true },
        },
      },
    });

    if (!crop) throw Errors.notFound('Crop');

    res.json({ success: true, data: { crop: formatCrop(crop) } });
  } catch (error) {
    next(error);
  }
}

// ─── POST /crops — Create crop listing ──────────────────────
export async function createCrop(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const farmerId = req.farmerId!;
    const farmer   = req.farmer!;

    const {
      name, quantity, pricePerKg, qualityGrade,
      harvestDate, description, village, district, state,
    } = req.body;

    const prismaGrade = GRADE_MAP[qualityGrade];
    if (!prismaGrade) throw Errors.badRequest(`Invalid quality grade: ${qualityGrade}`);

    // Handle uploaded image (from Cloudinary via multer)
    const file = req.file as any;
    const imageUrl      = file?.path      ?? null;
    const imagePublicId = file?.filename  ?? null;

    const crop = await prisma.crop.create({
      data: {
        farmerId,
        name: name.trim(),
        quantity:     parseFloat(quantity),
        pricePerKg:   parseFloat(pricePerKg),
        qualityGrade: prismaGrade,
        harvestDate:  new Date(harvestDate),
        description:  description?.trim() ?? null,
        village:      village  ?? farmer.village  ?? null,
        district:     district ?? farmer.district ?? null,
        state:        state    ?? farmer.state    ?? null,
        imageUrl,
        imagePublicId,
      },
      include: {
        farmer: { select: { id: true, name: true, village: true, district: true, state: true } },
      },
    });

    res.status(201).json({
      success: true,
      message: 'Crop listed successfully',
      data: { crop: formatCrop(crop) },
    });
  } catch (error) {
    next(error);
  }
}

// ─── PUT /crops/:id — Update crop ───────────────────────────
export async function updateCrop(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const farmerId = req.farmerId!;

    const existing = await prisma.crop.findFirst({ where: { id, isActive: true } });
    if (!existing) throw Errors.notFound('Crop');
    if (existing.farmerId !== farmerId) throw Errors.forbidden('You can only update your own crops');

    const { name, quantity, pricePerKg, qualityGrade, harvestDate, description, status, village, district, state } = req.body;

    const updateData: any = {};
    if (name)         updateData.name        = name.trim();
    if (quantity)     updateData.quantity    = parseFloat(quantity);
    if (pricePerKg)   updateData.pricePerKg  = parseFloat(pricePerKg);
    if (harvestDate)  updateData.harvestDate = new Date(harvestDate);
    if (description !== undefined) updateData.description = description?.trim() ?? null;
    if (village)      updateData.village     = village;
    if (district)     updateData.district    = district;
    if (state)        updateData.state       = state;
    if (status)       updateData.status      = status.toUpperCase() as CropStatus;
    if (qualityGrade) {
      const grade = GRADE_MAP[qualityGrade];
      if (!grade) throw Errors.badRequest(`Invalid quality grade: ${qualityGrade}`);
      updateData.qualityGrade = grade;
    }

    // Handle new image upload
    const file = req.file as any;
    if (file) {
      // Delete old image from Cloudinary
      if (existing.imagePublicId) {
        await deleteCloudinaryImage(existing.imagePublicId).catch(() => {});
      }
      updateData.imageUrl      = file.path;
      updateData.imagePublicId = file.filename;
    }

    const updated = await prisma.crop.update({
      where: { id },
      data: updateData,
      include: {
        farmer: { select: { id: true, name: true, village: true, district: true, state: true } },
      },
    });

    res.json({
      success: true,
      message: 'Crop updated successfully',
      data: { crop: formatCrop(updated) },
    });
  } catch (error) {
    next(error);
  }
}

// ─── DELETE /crops/:id — Soft delete ────────────────────────
export async function deleteCrop(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const farmerId = req.farmerId!;

    const existing = await prisma.crop.findFirst({ where: { id, isActive: true } });
    if (!existing) throw Errors.notFound('Crop');
    if (existing.farmerId !== farmerId) throw Errors.forbidden('You can only delete your own crops');

    await prisma.crop.update({ where: { id }, data: { isActive: false } });

    res.json({ success: true, message: 'Crop deleted successfully' });
  } catch (error) {
    next(error);
  }
}
