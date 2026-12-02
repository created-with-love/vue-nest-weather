/** Публічний контракт API. Усі величини метричні: °C, км/год, мм, гПа. Час — локальний для міста (ISO без зсуву). */

export interface Place {
  id: number;
  name: string;
  admin1: string | null;
  country: string | null;
  countryCode: string | null;
  latitude: number;
  longitude: number;
  timezone: string | null;
  population: number | null;
}

export interface CurrentWeather {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  precipitation: number;
  weatherCode: number;
  isDay: boolean;
  cloudCover: number;
  pressure: number;
  windSpeed: number;
  windGusts: number;
  windDirection: number;
}

export interface HourlyPoint {
  time: string;
  temperature: number;
  precipitationProbability: number | null;
  weatherCode: number;
  isDay: boolean;
}

export interface DailyPoint {
  date: string;
  weatherCode: number;
  temperatureMax: number;
  temperatureMin: number;
  precipitationSum: number;
  precipitationProbability: number | null;
  sunrise: string;
  sunset: string;
  uvIndexMax: number | null;
  windSpeedMax: number;
}

export interface AirQuality {
  europeanAqi: number | null;
  usAqi: number | null;
  pm10: number | null;
  pm2_5: number | null;
  ozone: number | null;
  nitrogenDioxide: number | null;
}

export interface Forecast {
  latitude: number;
  longitude: number;
  timezone: string;
  utcOffsetSeconds: number;
  elevation: number;
  current: CurrentWeather;
  hourly: HourlyPoint[];
  daily: DailyPoint[];
}

export interface WeatherReport extends Forecast {
  airQuality: AirQuality | null;
  /** Чи відповідь прогнозу взята з кешу бекенда */
  cached: boolean;
}
