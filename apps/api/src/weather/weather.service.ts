import { Injectable, Logger } from '@nestjs/common';
import { roundCoord } from '../common/geo.js';
import { OpenMeteoClient } from './open-meteo.client.js';
import { TtlCache } from './ttl-cache.js';
import { mapAirQuality, mapForecast, mapPlaces } from './weather.mapper.js';
import type {
  AirQuality,
  Forecast,
  Place,
  WeatherReport,
} from './weather.types.js';

const MINUTE = 60_000;

@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name);
  // Open-Meteo оновлює модель приблизно щогодини, а поточні дані — кожні 15 хв.
  private readonly forecasts = new TtlCache<Forecast>({
    ttlMs: 10 * MINUTE,
    staleMs: 60 * MINUTE,
  });
  private readonly air = new TtlCache<AirQuality | null>({
    ttlMs: 30 * MINUTE,
    staleMs: 120 * MINUTE,
  });
  // Назви міст майже не змінюються.
  private readonly places = new TtlCache<Place[]>({
    ttlMs: 24 * 60 * MINUTE,
    maxEntries: 2000,
  });

  constructor(private readonly client: OpenMeteoClient) {}

  async search(query: string, lang = 'en'): Promise<Place[]> {
    const key = `${lang}:${query.toLowerCase()}`;
    const { value } = await this.places.getOrLoad(key, async () =>
      mapPlaces(await this.client.searchPlaces(query, lang)),
    );
    return value;
  }

  async report(lat: number, lon: number): Promise<WeatherReport> {
    const latitude = roundCoord(lat);
    const longitude = roundCoord(lon);
    const key = `${latitude},${longitude}`;

    const [forecast, airQuality] = await Promise.all([
      this.forecasts.getOrLoad(key, async () =>
        mapForecast(await this.client.forecast(latitude, longitude)),
      ),
      // Якість повітря — другорядна: якщо впала, все одно показуємо прогноз.
      this.air
        .getOrLoad(key, async () =>
          mapAirQuality(await this.client.airQuality(latitude, longitude)),
        )
        .then((r) => r.value)
        .catch((err: Error) => {
          this.logger.warn(
            `Air quality unavailable for ${key}: ${err.message}`,
          );
          return null;
        }),
    ]);

    return { ...forecast.value, airQuality, cached: forecast.hit };
  }
}
