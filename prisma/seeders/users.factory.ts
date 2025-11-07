// user.factory.ts
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { faker } from "@faker-js/faker";

const prisma = new PrismaClient();

/**
 * Seed a default admin user. 
 * check the console for generated credentials.
 */
export async function seedDefaultAdminUser() {
    const admin = createRandomUser();
    const hash = await bcrypt.hash(admin.password, 10);

    await prisma.$transaction(async (tx) => {
        // Truncate tables (credentials will cascade delete due to foreign key)
        await tx.$executeRawUnsafe('TRUNCATE TABLE "User" RESTART IDENTITY CASCADE');

        // Create admin user with credentials
        await tx.user.create({
            data: {
                firstName: admin.firstName,
                lastName: admin.lastName,
                role: 'ADMIN',
                credential: {
                    create: {
                        email: admin.email,
                        passwordHash: hash,
                    },
                },
            },
        });
    });

    console.info(`Seed: admin user created with email ${admin.email} and password ${admin.password}`);
}

/**
 * Seed random users.
 * @param count 
 */
export async function seedRandomUsers(count: number) {
    await prisma.$transaction(async (tx) => {
        for (let i = 0; i < count; i++) {
            const user = createRandomUser();
            await tx.user.create({
                data: {
                    firstName: user.firstName,
                    lastName: user.lastName,
                    role: user.role,
                    credential: {
                        create: {
                            email: user.email,
                            passwordHash: await bcrypt.hash(user.password, 10),
                        },
                    },
                },
            });
        }
    });

    console.info(`Seed: ${count} random users created`);
}

/**
 * Generate a random password.
 * @param length 
 * @returns 
 */
function generateRandomPassword(length: number): string {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+[]{}<>?,.';
    const bytes = randomBytes(length);
    return Array.from(bytes).map(b => charset[b % charset.length]).join('');
}

/**
 * Create a random user.
 * @returns 
 */
function createRandomUser(): RandomUserDTO {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const email = faker.internet.email({ firstName, lastName });
    const password = generateRandomPassword(12);
    return { firstName, lastName, email, password, role: 'USER' };
}

/**
 * Random User DTO
 */
interface RandomUserDTO {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: 'ADMIN' | 'USER';
}