// user.factory.ts
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export async function seedDefaultAdminUser() {
    const password = process.env.ADMIN_PASSWORD || 'ChangeMe123!'; // change before production
    const hash = await bcrypt.hash(password, 10);

    await prisma.user.upsert({
        where: { email: 'admin@deskbird.local' },
        update: {},
        create: {
            email: 'admin@deskbird.local',
            passwordHash: hash,
            firstName: 'Deskbird',
            lastName: 'Admin',
            role: 'ADMIN',
        },
    });

    console.info('Seed: admin user created with email admin@deskbird.local');

}
