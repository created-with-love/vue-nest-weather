import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { SESSION_COOKIE } from '../common/constants.js';
import { CredentialsDto, SettingsDto } from './auth.dto.js';
import { AuthGuard, CurrentUser } from './auth.guard.js';
import { AuthService, type SessionUser } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async register(
    @Body() dto: CredentialsDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, session } = await this.auth.register(dto.email, dto.password);
    setSessionCookie(res, session);
    return { user };
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(
    @Body() dto: CredentialsDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, session } = await this.auth.login(dto.email, dto.password);
    setSessionCookie(res, session);
    return { user };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.[SESSION_COOKIE]);
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    return { ok: true };
  }

  /** Поточний користувач або null — без 401, щоб фронт не сипав помилками в консоль для гостей. */
  @Get('me')
  async me(@Req() req: Request) {
    return {
      user: await this.auth.userFromToken(req.cookies?.[SESSION_COOKIE]),
    };
  }

  @Patch('settings')
  @UseGuards(AuthGuard)
  async settings(@CurrentUser() user: SessionUser, @Body() dto: SettingsDto) {
    return { user: await this.auth.updateSettings(user.id, dto.units) };
  }
}

function setSessionCookie(
  res: Response,
  s: { token: string; expiresAt: Date },
) {
  res.cookie(SESSION_COOKIE, s.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    expires: s.expiresAt,
    path: '/',
  });
}
