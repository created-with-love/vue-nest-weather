import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { DUMMY_PASSWORD_HASH, SESSION_TTL_MS } from '../common/constants.js';
import {
  hashPassword,
  randomToken,
  sha256,
  verifyPassword,
} from '../common/crypto.js';

export interface SessionUser {
  id: string;
  email: string;
  units: 'metric' | 'imperial';
}

const USER_SELECT = { id: true, email: true, units: true } as const;

const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(email: string, password: string) {
    const passwordHash = await hashPassword(password);
    try {
      const user = await this.prisma.user.create({
        data: { email: email.toLowerCase(), passwordHash },
        select: USER_SELECT,
      });
      return { user, session: await this.createSession(user.id) };
    } catch (e) {
      if (isUniqueViolation(e))
        throw new ConflictException(
          'An account with this email already exists',
        );
      throw e;
    }
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    // Однакова помилка (і однаковий час) для неіснуючого email та невірного пароля.
    const ok = await verifyPassword(
      password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );
    if (!user || !ok)
      throw new UnauthorizedException('Wrong email or password');
    const { id, units } = user;
    return {
      user: { id, email: user.email, units } as SessionUser,
      session: await this.createSession(id),
    };
  }

  async logout(token: string | undefined) {
    if (token)
      await this.prisma.session.deleteMany({
        where: { tokenHash: sha256(token) },
      });
  }

  async userFromToken(token: string | undefined): Promise<SessionUser | null> {
    if (!token) return null;
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: sha256(token) },
      include: { user: { select: USER_SELECT } },
    });
    if (!session || session.expiresAt < new Date()) return null;
    return session.user;
  }

  updateSettings(
    userId: string,
    units: SessionUser['units'],
  ): Promise<SessionUser> {
    return this.prisma.user.update({
      where: { id: userId },
      data: { units },
      select: USER_SELECT,
    });
  }

  private async createSession(userId: string) {
    const token = randomToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await this.prisma.session.create({
      data: { tokenHash: sha256(token), userId, expiresAt },
    });
    return { token, expiresAt };
  }
}
