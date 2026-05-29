import { PrismaClient, QualityGrade, CropStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create sample farmers
  const farmer1 = await prisma.farmer.upsert({
    where: { phone: '+919876543210' },
    update: {},
    create: {
      phone: '+919876543210',
      name: 'Ramu Patil',
      village: 'Koppal',
      district: 'Koppal',
      state: 'Karnataka',
      pincode: '583231',
      isVerified: true,
    },
  });

  const farmer2 = await prisma.farmer.upsert({
    where: { phone: '+919845678901' },
    update: {},
    create: {
      phone: '+919845678901',
      name: 'Savita Devi',
      village: 'Bidar',
      district: 'Bidar',
      state: 'Karnataka',
      pincode: '585401',
      isVerified: true,
    },
  });

  // Create sample crops
  await prisma.crop.createMany({
    skipDuplicates: true,
    data: [
      {
        farmerId: farmer1.id,
        name: 'Tomato',
        quantity: 500,
        pricePerKg: 18.5,
        qualityGrade: QualityGrade.A_PLUS,
        harvestDate: new Date('2026-06-01'),
        description: 'Fresh hybrid tomatoes, no pesticides used in last 30 days',
        village: 'Koppal',
        district: 'Koppal',
        state: 'Karnataka',
        status: CropStatus.AVAILABLE,
      },
      {
        farmerId: farmer1.id,
        name: 'Onion',
        quantity: 1200,
        pricePerKg: 22.0,
        qualityGrade: QualityGrade.A,
        harvestDate: new Date('2026-05-25'),
        description: 'Red onions, medium to large size, good shelf life',
        village: 'Koppal',
        district: 'Koppal',
        state: 'Karnataka',
        status: CropStatus.AVAILABLE,
      },
      {
        farmerId: farmer2.id,
        name: 'Cotton',
        quantity: 800,
        pricePerKg: 65.0,
        qualityGrade: QualityGrade.A,
        harvestDate: new Date('2026-06-10'),
        description: 'Bt cotton, good staple length',
        village: 'Bidar',
        district: 'Bidar',
        state: 'Karnataka',
        status: CropStatus.AVAILABLE,
      },
    ],
  });

  console.log('✅ Seeding complete!');
  console.log(`   Farmers: ${await prisma.farmer.count()}`);
  console.log(`   Crops: ${await prisma.crop.count()}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
