import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import {
  AIR_QUALITY_CURRENT,
  FORECAST_CURRENT,
  FORECAST_DAILY,
  FORECAST_HOURLY,
  type RawAirQuality,
  type RawForecast,
  type RawGeocoding,
} from './weather.mapper.js';

const TIMEOUT_MS = 8_000;

/** Тонкий HTTP-клієнт Open-Meteo (https://open-meteo.com, без API-ключа). */
@Injectable()
export class OpenMeteoClient {
  private readonly logger = new Logger(OpenMeteoClient.name);
  private readonly forecastUrl =
    process.env.OPEN_METEO_FORECAST_URL ??
    'https://api.open-meteo.com/v1/forecast';
  private readonly geocodingUrl =
    process.env.OPEN_METEO_GEOCODING_URL ??
    'https://geocoding-api.open-meteo.com/v1/search';
  private readonly airQualityUrl =
    process.env.OPEN_METEO_AIR_QUALITY_URL ??
    'https://air-quality-api.open-meteo.com/v1/air-quality';

  searchPlaces(name: string, language: string, count = 8) {
    return this.get<RawGeocoding>(this.geocodingUrl, {
      name,
      count,
      language,
      format: 'json',
    });
  }

  forecast(latitude: number, longitude: number) {
    return this.get<RawForecast>(this.forecastUrl, {
      latitude,
      longitude,
      current: FORECAST_CURRENT.join(','),
      hourly: FORECAST_HOURLY.join(','),
      daily: FORECAST_DAILY.join(','),
      forecast_hours: 24,
      forecast_days: 7,
      timezone: 'auto',
    });
  }

  airQuality(latitude: number, longitude: number) {
    return this.get<RawAirQuality>(this.airQualityUrl, {
      latitude,
      longitude,
      current: AIR_QUALITY_CURRENT.join(','),
      timezone: 'auto',
    });
  }

  private async get<T>(
    base: string,
    params: Record<string, string | number>,
  ): Promise<T> {
    const url = new URL(base);
    for (const [k, v] of Object.entries(params))
      url.searchParams.set(k, String(v));
    let res: Response;
    try {
      res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (err) {
      this.logger.warn(
        `Open-Meteo request failed: ${url.pathname} — ${(err as Error).message}`,
      );
      throw new BadGatewayException(
        'Weather provider is unavailable, try again later',
      );
    }
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      this.logger.warn(
        `Open-Meteo ${res.status} for ${url.pathname}: ${body.slice(0, 200)}`,
      );
      throw new BadGatewayException('Weather provider returned an error');
    }
    return (await res.json()) as T;
  }
}
