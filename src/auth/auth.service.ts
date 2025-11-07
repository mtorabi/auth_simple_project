import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    const credential = await this.prisma.userCredential.findUnique({
      where: { email },
      include: {
        user: true,
      },
    });

    if (!credential) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, credential.passwordHash);
    
    if (!isPasswordValid) {
      return null;
    }

    const { passwordHash, ...result } = credential;
    return result;
  }

  async login(user: any) {
    const payload = {
      email: user.email,
      sub: user.userId,
      role: user.user.role,
    };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: '15m', // Short-lived access token
    });

    const refreshToken = this.jwtService.sign(
      { sub: user.userId },
      {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET') || 'refresh-secret-key',
        expiresIn: '7d', // Long-lived refresh token
      },
    );

    // Hash and store refresh token in database
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    await this.prisma.userCredential.update({
      where: { id: user.id },
      data: { refreshToken: hashedRefreshToken },
    });

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: {
        id: user.userId,
        email: user.email,
        firstName: user.user.firstName,
        lastName: user.user.lastName,
        role: user.user.role,
      },
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      // Verify refresh token
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET') || 'refresh-secret-key',
      });

      // Get user and their stored refresh token
      const credential = await this.prisma.userCredential.findUnique({
        where: { userId: payload.sub },
        include: { user: true },
      });

      if (!credential || !credential.refreshToken) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Verify the refresh token matches the one in database
      const isRefreshTokenValid = await bcrypt.compare(
        refreshToken,
        credential.refreshToken,
      );

      if (!isRefreshTokenValid) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Generate new access token
      const newPayload = {
        email: credential.email,
        sub: credential.userId,
        role: credential.user.role,
      };

      const accessToken = this.jwtService.sign(newPayload, {
        expiresIn: '15m',
      });

      return {
        access_token: accessToken,
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async logout(userId: number) {
    // Remove refresh token from database
    await this.prisma.userCredential.update({
      where: { userId },
      data: { refreshToken: null },
    });

    return { message: 'Logged out successfully' };
  }
}
