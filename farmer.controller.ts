import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { Errors } from '../utils/AppError';
import { CropStatus } from '@prisma/client';

// ─── GET /farmers/profile ────────────────────────────────────
export async function getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const farmer = await prisma.farmer.findUnique({
      where: { id: req.farmerId! },
      select: {
        id: true, phone: true, name: true,
        village: true, district: true, state: true, pincode: true,
        profileImage: true, isVerified: true, createdAt: true,
        _count: { select: { crops: { where: { isActive: true } } } },
      },
    });
    if (!farmer) throw Errors.notFound('Farmer');

    // Crop stats
    const [available, sold] = await Promise.all([
      prisma.crop.count({ where: { farmerId: req.farmerId!, status: CropStatus.AVAILABLE, isActive: true } }),
      prisma.crop.count({ where: { farmerId: req.farmerId!, status: CropStatus.SOLD, isActive: true } }),
    ]);

    res.json({
      success: true,
      data: {
        farmer: {
          ...farmer,
          totalCrops: farmer._count.crops,
          stats: { available, sold },
          profileComplete: !!(farmer.name && farmer.village && farmer.district && farmer.state),
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── PUT /farmers/profile ────────────────────────────────────
export async function updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, village, district, state, pincode } = req.body;

    const updateData: any = {};
    if (name    !== undefined) updateData.name    = name?.trim()    ?? null;
    if (village !== undefined) updateData.village = village?.trim() ?? null;
    if (district!== undefined) updateData.district= district?.trim()?? null;
    if (state   !== undefined) updateData.state   = state?.trim()   ?? null;
    if (pincode !== undefined) updateData.pincode  = pincode?.trim() ?? null;

    // Profile image
    const file = req.file as any;
    if (file) {
      updateData.profileImage = file.path;
    }

    const farmer = await prisma.farmer.update({
      where: { id: req.farmerId! },
      data: updateData,
      select: {
        id: true, phone: true, name: true,
        village: true, district: true, state: true, pincode: true,
        profileImage: true, isVerified: true,
      },
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { farmer },
    });
  } catch (error) {
    next(error);
  }
}

// ─── GET /farmers/:id — Public farmer profile ───────────────
export async function getFarmerById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const farmer = await prisma.farmer.findUnique({
      where: { id: req.params.id, isActive: true },
      select: {
        id: true, name: true, village: true, district: true, state: true,
        profileImage: true, createdAt: true,
        _count: { select: { crops: { where: { isActive: true, status: CropStatus.AVAILABLE } } } },
      },
    });
    if (!farmer) throw Errors.notFound('Farmer');

    res.json({ success: true, data: { farmer } });
  } catch (error) {
    next(error);
  }
}
