import './env.js';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth/auth.controller.js';
import { AuthGuard } from './auth/auth.guard.js';
import { AuthService } from './auth/auth.service.js';
import { HealthController } from './health/health.controller.js';
import { PlacesController } from './places/places.controller.js';
import { PlacesService } from './places/places.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { OpenMeteoClient } from './weather/open-meteo.client.js';
import { WeatherController } from './weather/weather.controller.js';
import { WeatherService } from './weather/weather.service.js';

@Module({
  imports: [
    PrismaModule,
    // За замовчуванням 300 запитів/хв з одного IP; суворіші ліміти — на auth і погоду.
    ThrottlerModule.forRoot({
      throttlers: [{ name: 'default', ttl: 60_000, limit: 300 }],
      skipIf: () => process.env.THROTTLE_DISABLED === '1',
    }),
  ],
  controllers: [
    HealthController,
    AuthController,
    WeatherController,
    PlacesController,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    AuthService,
    AuthGuard,
    OpenMeteoClient,
    WeatherService,
    PlacesService,
  ],
})
export class AppModule {}
