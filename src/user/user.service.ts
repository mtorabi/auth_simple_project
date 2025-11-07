import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async create(createUserDto: CreateUserDto) {
    const { email, password, ...userData } = createUserDto;

    // Check if user with email already exists
    const existingUser = await this.prisma.userCredential.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user with credential
    const user = await this.prisma.user.create({
      data: {
        ...userData,
        credential: {
          create: {
            email,
            passwordHash,
          },
        },
      },
      include: {
        credential: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    return user;
  }

  async findAll() {
    return this.prisma.user.findMany({
      include: {
        credential: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        credential: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    // Check if user exists
    await this.findOne(id);

    // Update user
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        firstName: updateUserDto.firstName,
        lastName: updateUserDto.lastName,
      }
    });

    return user;
  }

  async remove(id: number) {
    // Check if user exists
    await this.findOne(id);

    // Delete user (cascade will delete credential)
    await this.prisma.user.delete({
      where: { id },
    });

    return { id, deleted: true };
  }
}
