import type { AirQuality, Forecast, Place } from './weather.types.js';

/** Змінні, які запитуємо в Open-Meteo. Порядок неважливий, але набір має збігатися з маппером нижче. */
export const FORECAST_CURRENT = [
  'temperature_2m',
  'apparent_temperature',
  'relative_humidity_2m',
  'precipitation',
  'weather_code',
  'is_day',
  'cloud_cover',
  'pressure_msl',
  'wind_speed_10m',
  'wind_gusts_10m',
  'wind_direction_10m',
] as const;
export const FORECAST_HOURLY = [
  'temperature_2m',
  'precipitation_probability',
  'weather_code',
  'is_day',
] as const;
export const FORECAST_DAILY = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_sum',
  'precipitation_probability_max',
  'sunrise',
  'sunset',
  'uv_index_max',
  'wind_speed_10m_max',
] as const;
export const AIR_QUALITY_CURRENT = [
  'european_aqi',
  'us_aqi',
  'pm10',
  'pm2_5',
  'ozone',
  'nitrogen_dioxide',
] as const;

type Series<K extends string, V = number | null> = { time: string[] } & Record<
  K,
  V[]
>;

export interface RawForecast {
  latitude: number;
  longitude: number;
  timezone: string;
  utc_offset_seconds: number;
  elevation: number;
  current: { time: string } & Record<(typeof FORECAST_CURRENT)[number], number>;
  hourly: Series<(typeof FORECAST_HOURLY)[number]>;
  daily: Series<
    Exclude<(typeof FORECAST_DAILY)[number], 'sunrise' | 'sunset'>
  > &
    Record<'sunrise' | 'sunset', string[]>;
}

export interface RawAirQuality {
  current?: Partial<
    Record<(typeof AIR_QUALITY_CURRENT)[number], number | null>
  >;
}

export interface RawGeocoding {
  /** Open-Meteo не повертає `results`, якщо нічого не знайдено */
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    country_code?: string;
    admin1?: string;
    timezone?: string;
    population?: number;
  }>;
}

const num = (v: number | null | undefined, fallback = 0) =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const numOrNull = (v: number | null | undefined) =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;

export function mapForecast(raw: RawForecast): Forecast {
  const c = raw.current;
  const h = raw.hourly;
  const d = raw.daily;
  return {
    latitude: raw.latitude,
    longitude: raw.longitude,
    timezone: raw.timezone,
    utcOffsetSeconds: raw.utc_offset_seconds,
    elevation: raw.elevation,
    current: {
      time: c.time,
      temperature: num(c.temperature_2m),
      apparentTemperature: num(c.apparent_temperature),
      humidity: num(c.relative_humidity_2m),
      precipitation: num(c.precipitation),
      weatherCode: num(c.weather_code),
      isDay: c.is_day === 1,
      cloudCover: num(c.cloud_cover),
      pressure: num(c.pressure_msl),
      windSpeed: num(c.wind_speed_10m),
      windGusts: num(c.wind_gusts_10m),
      windDirection: num(c.wind_direction_10m),
    },
    hourly: h.time.map((time, i) => ({
      time,
      temperature: num(h.temperature_2m[i]),
      precipitationProbability: numOrNull(h.precipitation_probability[i]),
      weatherCode: num(h.weather_code[i]),
      isDay: h.is_day[i] === 1,
    })),
    daily: d.time.map((date, i) => ({
      date,
      weatherCode: num(d.weather_code[i]),
      temperatureMax: num(d.temperature_2m_max[i]),
      temperatureMin: num(d.temperature_2m_min[i]),
      precipitationSum: num(d.precipitation_sum[i]),
      precipitationProbability: numOrNull(d.precipitation_probability_max[i]),
      sunrise: d.sunrise[i],
      sunset: d.sunset[i],
      uvIndexMax: numOrNull(d.uv_index_max[i]),
      windSpeedMax: num(d.wind_speed_10m_max[i]),
    })),
  };
}

export function mapAirQuality(raw: RawAirQuality): AirQuality | null {
  const c = raw.current;
  if (!c) return null;
  return {
    europeanAqi: numOrNull(c.european_aqi),
    usAqi: numOrNull(c.us_aqi),
    pm10: numOrNull(c.pm10),
    pm2_5: numOrNull(c.pm2_5),
    ozone: numOrNull(c.ozone),
    nitrogenDioxide: numOrNull(c.nitrogen_dioxide),
  };
}

export function mapPlaces(raw: RawGeocoding): Place[] {
  return (raw.results ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    admin1: r.admin1 ?? null,
    country: r.country ?? null,
    countryCode: r.country_code ?? null,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone ?? null,
    population: r.population ?? null,
  }));
}
