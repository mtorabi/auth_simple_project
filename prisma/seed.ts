import { PrismaClient } from '@prisma/client';
import { seedDefaultAdminUser } from './seeders/admin-user.factory';   

const prisma = new PrismaClient();

async function main() {
  await seedDefaultAdminUser();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
