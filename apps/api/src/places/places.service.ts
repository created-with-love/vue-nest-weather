import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MAX_FAVORITES, MAX_RECENT } from '../common/constants.js';
import { roundCoord } from '../common/geo.js';
import { PrismaService } from '../prisma/prisma.module.js';
import type { PlaceDto } from './place.dto.js';

const PLACE_SELECT = {
  id: true,
  name: true,
  admin1: true,
  country: true,
  countryCode: true,
  latitude: true,
  longitude: true,
  timezone: true,
} as const;

function normalize(p: PlaceDto) {
  return {
    name: p.name.trim(),
    admin1: p.admin1 ?? null,
    country: p.country ?? null,
    countryCode: p.countryCode?.toUpperCase() ?? null,
    latitude: roundCoord(p.latitude),
    longitude: roundCoord(p.longitude),
    timezone: p.timezone ?? null,
  };
}

@Injectable()
export class PlacesService {
  constructor(private readonly prisma: PrismaService) {}

  listFavorites(userId: string) {
    return this.prisma.favoriteCity.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: PLACE_SELECT,
    });
  }

  /** Ідемпотентно: повторне додавання того самого міста повертає існуючий запис. */
  async addFavorite(userId: string, dto: PlaceDto) {
    const data = normalize(dto);
    const where = {
      userId_latitude_longitude: {
        userId,
        latitude: data.latitude,
        longitude: data.longitude,
      },
    };
    const existing = await this.prisma.favoriteCity.findUnique({
      where,
      select: PLACE_SELECT,
    });
    if (existing) return existing;
    const count = await this.prisma.favoriteCity.count({ where: { userId } });
    if (count >= MAX_FAVORITES) {
      throw new BadRequestException(
        `You can save up to ${MAX_FAVORITES} favorite cities`,
      );
    }
    return this.prisma.favoriteCity.upsert({
      where,
      create: { ...data, userId },
      update: {},
      select: PLACE_SELECT,
    });
  }

  async removeFavorite(userId: string, id: string) {
    const { count } = await this.prisma.favoriteCity.deleteMany({
      where: { id, userId },
    });
    if (!count) throw new NotFoundException();
  }

  listRecent(userId: string) {
    return this.prisma.recentCity.findMany({
      where: { userId },
      orderBy: { viewedAt: 'desc' },
      take: MAX_RECENT,
      select: PLACE_SELECT,
    });
  }

  /** Оновлює час перегляду і залишає лише останні MAX_RECENT міст. */
  async touchRecent(userId: string, dto: PlaceDto) {
    const data = normalize(dto);
    await this.prisma.$transaction(async (tx) => {
      await tx.recentCity.upsert({
        where: {
          userId_latitude_longitude: {
            userId,
            latitude: data.latitude,
            longitude: data.longitude,
          },
        },
        create: { ...data, userId },
        update: { ...data, viewedAt: new Date() },
      });
      const stale = await tx.recentCity.findMany({
        where: { userId },
        orderBy: { viewedAt: 'desc' },
        skip: MAX_RECENT,
        select: { id: true },
      });
      if (stale.length)
        await tx.recentCity.deleteMany({
          where: { id: { in: stale.map((s) => s.id) } },
        });
    });
  }

  async clearRecent(userId: string) {
    await this.prisma.recentCity.deleteMany({ where: { userId } });
  }
}
