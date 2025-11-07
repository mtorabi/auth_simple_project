import { PrismaClient } from '@prisma/client';
import { seedDefaultAdminUser, seedRandomUsers } from './seeders/users.factory';

const prisma = new PrismaClient();

async function main() {
  if (process.env.SEED_ADMIN_USER === 'true') {
    await seedDefaultAdminUser();
  }
  if (process.env.SEED_RANDOM_USERS) {
    const count = parseInt(process.env.SEED_RANDOM_USERS, 10);
    await seedRandomUsers(count);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
