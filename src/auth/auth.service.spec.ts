import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { UnauthorizedException } from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

jest.mock('bcryptjs');

describe('AuthService', () => {
  let service: AuthService;
  let prismaService: PrismaService;
  let jwtService: JwtService;
  let configService: ConfigService;

  const mockCredential = {
    id: 1,
    userId: 1,
    email: 'john.doe@example.com',
    passwordHash: 'hashed-password',
    refreshToken: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    user: {
      id: 1,
      firstName: 'John',
      lastName: 'Doe',
      role: Role.USER,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };

  const mockPrismaService = {
    userCredential: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockJwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prismaService = module.get<PrismaService>(PrismaService);
    jwtService = module.get<JwtService>(JwtService);
    configService = module.get<ConfigService>(ConfigService);

    // Reset all mocks
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('should return user when credentials are valid', async () => {
      mockPrismaService.userCredential.findUnique.mockResolvedValue(mockCredential);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.validateUser('john.doe@example.com', 'password123');

      expect(result).toBeDefined();
      expect(result.email).toBe('john.doe@example.com');
      expect(result.passwordHash).toBeUndefined();
      expect(prismaService.userCredential.findUnique).toHaveBeenCalledWith({
        where: { email: 'john.doe@example.com' },
        include: { user: true },
      });
      expect(bcrypt.compare).toHaveBeenCalledWith('password123', 'hashed-password');
    });

    it('should return null when user does not exist', async () => {
      mockPrismaService.userCredential.findUnique.mockResolvedValue(null);

      const result = await service.validateUser('nonexistent@example.com', 'password123');

      expect(result).toBeNull();
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('should return null when password is invalid', async () => {
      mockPrismaService.userCredential.findUnique.mockResolvedValue(mockCredential);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const result = await service.validateUser('john.doe@example.com', 'wrongpassword');

      expect(result).toBeNull();
      expect(bcrypt.compare).toHaveBeenCalledWith('wrongpassword', 'hashed-password');
    });
  });

  describe('login', () => {
    const mockUser = {
      id: 1,
      userId: 1,
      email: 'john.doe@example.com',
      user: {
        firstName: 'John',
        lastName: 'Doe',
        role: Role.USER,
      },
    };

    beforeEach(() => {
      mockJwtService.sign.mockReturnValueOnce('mock-access-token').mockReturnValueOnce('mock-refresh-token');
      mockConfigService.get.mockReturnValue('refresh-secret-key');
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-refresh-token');
      mockPrismaService.userCredential.update.mockResolvedValue({});
    });

    it('should generate access and refresh tokens', async () => {
      const result = await service.login(mockUser);

      expect(result).toHaveProperty('access_token', 'mock-access-token');
      expect(result).toHaveProperty('refresh_token', 'mock-refresh-token');
      expect(result).toHaveProperty('user');
    });

    it('should create JWT with correct payload', async () => {
      await service.login(mockUser);

      expect(jwtService.sign).toHaveBeenNthCalledWith(
        1,
        {
          email: 'john.doe@example.com',
          sub: 1,
          role: Role.USER,
        },
        { expiresIn: '15m' },
      );

      expect(jwtService.sign).toHaveBeenNthCalledWith(
        2,
        { sub: 1 },
        {
          secret: 'refresh-secret-key',
          expiresIn: '7d',
        },
      );
    });

    it('should store hashed refresh token in database', async () => {
      await service.login(mockUser);

      expect(bcrypt.hash).toHaveBeenCalledWith('mock-refresh-token', 10);
      expect(prismaService.userCredential.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { refreshToken: 'hashed-refresh-token' },
      });
    });

    it('should return user information', async () => {
      const result = await service.login(mockUser);

      expect(result.user).toEqual({
        id: 1,
        email: 'john.doe@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: Role.USER,
      });
    });
  });

  describe('refreshToken', () => {
    const mockStoredCredential = {
      ...mockCredential,
      refreshToken: 'stored-hashed-refresh-token',
    };

    beforeEach(() => {
      mockConfigService.get.mockReturnValue('refresh-secret-key');
    });

    it('should generate new access token with valid refresh token', async () => {
      mockJwtService.verify.mockReturnValue({ sub: 1 });
      mockPrismaService.userCredential.findUnique.mockResolvedValue(mockStoredCredential);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockJwtService.sign.mockReturnValue('new-access-token');

      const result = await service.refreshToken('valid-refresh-token');

      expect(result).toEqual({
        access_token: 'new-access-token',
      });
      expect(jwtService.verify).toHaveBeenCalledWith('valid-refresh-token', {
        secret: 'refresh-secret-key',
      });
    });

    it('should verify refresh token matches database', async () => {
      mockJwtService.verify.mockReturnValue({ sub: 1 });
      mockPrismaService.userCredential.findUnique.mockResolvedValue(mockStoredCredential);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockJwtService.sign.mockReturnValue('new-access-token');

      await service.refreshToken('valid-refresh-token');

      expect(bcrypt.compare).toHaveBeenCalledWith('valid-refresh-token', 'stored-hashed-refresh-token');
    });

    it('should throw UnauthorizedException when refresh token is invalid', async () => {
      mockJwtService.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await expect(service.refreshToken('invalid-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException when user not found', async () => {
      mockJwtService.verify.mockReturnValue({ sub: 999 });
      mockPrismaService.userCredential.findUnique.mockResolvedValue(null);

      await expect(service.refreshToken('valid-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException when no refresh token stored', async () => {
      mockJwtService.verify.mockReturnValue({ sub: 1 });
      mockPrismaService.userCredential.findUnique.mockResolvedValue({
        ...mockCredential,
        refreshToken: null,
      });

      await expect(service.refreshToken('valid-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException when refresh token does not match', async () => {
      mockJwtService.verify.mockReturnValue({ sub: 1 });
      mockPrismaService.userCredential.findUnique.mockResolvedValue(mockStoredCredential);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.refreshToken('wrong-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should create new access token with correct payload', async () => {
      mockJwtService.verify.mockReturnValue({ sub: 1 });
      mockPrismaService.userCredential.findUnique.mockResolvedValue(mockStoredCredential);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockJwtService.sign.mockReturnValue('new-access-token');

      await service.refreshToken('valid-refresh-token');

      expect(jwtService.sign).toHaveBeenCalledWith(
        {
          email: 'john.doe@example.com',
          sub: 1,
          role: Role.USER,
        },
        { expiresIn: '15m' },
      );
    });
  });

  describe('logout', () => {
    it('should remove refresh token from database', async () => {
      mockPrismaService.userCredential.update.mockResolvedValue({});

      const result = await service.logout(1);

      expect(prismaService.userCredential.update).toHaveBeenCalledWith({
        where: { userId: 1 },
        data: { refreshToken: null },
      });
      expect(result).toEqual({ message: 'Logged out successfully' });
    });

    it('should return success message', async () => {
      mockPrismaService.userCredential.update.mockResolvedValue({});

      const result = await service.logout(1);

      expect(result.message).toBe('Logged out successfully');
    });
  });
});
