import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LoginDto, RefreshTokenDto } from './dto';
import { Role } from '@prisma/client';

describe('AuthController', () => {
  let controller: AuthController;
  let service: AuthService;

  const mockUser = {
    id: 1,
    userId: 1,
    email: 'john.doe@example.com',
    user: {
      id: 1,
      firstName: 'John',
      lastName: 'Doe',
      role: Role.USER,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };

  const mockLoginResponse = {
    access_token: 'mock-access-token',
    refresh_token: 'mock-refresh-token',
    user: {
      id: 1,
      email: 'john.doe@example.com',
      firstName: 'John',
      lastName: 'Doe',
      role: Role.USER,
    },
  };

  const mockRefreshResponse = {
    access_token: 'new-mock-access-token',
  };

  const mockLogoutResponse = {
    message: 'Logged out successfully',
  };

  const mockAuthService = {
    login: jest.fn(),
    refreshToken: jest.fn(),
    logout: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('login', () => {
    it('should successfully login a user', async () => {
      const loginDto: LoginDto = {
        email: 'john.doe@example.com',
        password: 'password123',
      };

      const mockRequest = {
        user: mockUser,
      };

      mockAuthService.login.mockResolvedValue(mockLoginResponse);

      const result = await controller.login(mockRequest, loginDto);

      expect(result).toEqual(mockLoginResponse);
      expect(service.login).toHaveBeenCalledWith(mockUser);
      expect(service.login).toHaveBeenCalledTimes(1);
    });

    it('should return access token and refresh token', async () => {
      const loginDto: LoginDto = {
        email: 'john.doe@example.com',
        password: 'password123',
      };

      const mockRequest = {
        user: mockUser,
      };

      mockAuthService.login.mockResolvedValue(mockLoginResponse);

      const result = await controller.login(mockRequest, loginDto);

      expect(result).toHaveProperty('access_token');
      expect(result).toHaveProperty('refresh_token');
      expect(result).toHaveProperty('user');
      expect(result.user.email).toBe('john.doe@example.com');
    });
  });

  describe('refresh', () => {
    it('should successfully refresh an access token', async () => {
      const refreshTokenDto: RefreshTokenDto = {
        refreshToken: 'valid-refresh-token',
      };

      mockAuthService.refreshToken.mockResolvedValue(mockRefreshResponse);

      const result = await controller.refresh(refreshTokenDto);

      expect(result).toEqual(mockRefreshResponse);
      expect(service.refreshToken).toHaveBeenCalledWith(refreshTokenDto.refreshToken);
      expect(service.refreshToken).toHaveBeenCalledTimes(1);
    });

    it('should return new access token', async () => {
      const refreshTokenDto: RefreshTokenDto = {
        refreshToken: 'valid-refresh-token',
      };

      mockAuthService.refreshToken.mockResolvedValue(mockRefreshResponse);

      const result = await controller.refresh(refreshTokenDto);

      expect(result).toHaveProperty('access_token');
      expect(result.access_token).toBe('new-mock-access-token');
    });
  });

  describe('logout', () => {
    it('should successfully logout a user', async () => {
      const mockRequest = {
        user: {
          userId: 1,
          email: 'john.doe@example.com',
          role: Role.USER,
        },
      };

      mockAuthService.logout.mockResolvedValue(mockLogoutResponse);

      const result = await controller.logout(mockRequest);

      expect(result).toEqual(mockLogoutResponse);
      expect(service.logout).toHaveBeenCalledWith(1);
      expect(service.logout).toHaveBeenCalledTimes(1);
    });

    it('should return success message', async () => {
      const mockRequest = {
        user: {
          userId: 1,
          email: 'john.doe@example.com',
          role: Role.USER,
        },
      };

      mockAuthService.logout.mockResolvedValue(mockLogoutResponse);

      const result = await controller.logout(mockRequest);

      expect(result).toHaveProperty('message');
      expect(result.message).toBe('Logged out successfully');
    });
  });

  describe('getProfile', () => {
    it('should return user profile', () => {
      const mockRequest = {
        user: {
          userId: 1,
          email: 'john.doe@example.com',
          role: Role.USER,
        },
      };

      const result = controller.getProfile(mockRequest);

      expect(result).toEqual(mockRequest.user);
      expect(result.userId).toBe(1);
      expect(result.email).toBe('john.doe@example.com');
    });
  });
});
