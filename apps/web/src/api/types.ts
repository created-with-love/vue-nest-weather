/** Дзеркало контракту API (apps/api/src/weather/weather.types.ts). Усі величини метричні. */

export type Units = 'metric' | 'imperial'

export interface User {
  id: string
  email: string
  units: Units
}

export interface Place {
  name: string
  admin1?: string | null
  country?: string | null
  countryCode?: string | null
  latitude: number
  longitude: number
  timezone?: string | null
}

export interface SearchResult extends Place {
  id: number
  population: number | null
}

export interface SavedPlace extends Place {
  id: string
}

export interface CurrentWeather {
  time: string
  temperature: number
  apparentTemperature: number
  humidity: number
  precipitation: number
  weatherCode: number
  isDay: boolean
  cloudCover: number
  pressure: number
  windSpeed: number
  windGusts: number
  windDirection: number
}

export interface HourlyPoint {
  time: string
  temperature: number
  precipitationProbability: number | null
  weatherCode: number
  isDay: boolean
}

export interface DailyPoint {
  date: string
  weatherCode: number
  temperatureMax: number
  temperatureMin: number
  precipitationSum: number
  precipitationProbability: number | null
  sunrise: string
  sunset: string
  uvIndexMax: number | null
  windSpeedMax: number
}

export interface AirQuality {
  europeanAqi: number | null
  usAqi: number | null
  pm10: number | null
  pm2_5: number | null
  ozone: number | null
  nitrogenDioxide: number | null
}

export interface WeatherReport {
  latitude: number
  longitude: number
  timezone: string
  utcOffsetSeconds: number
  elevation: number
  current: CurrentWeather
  hourly: HourlyPoint[]
  daily: DailyPoint[]
  airQuality: AirQuality | null
  cached: boolean
}
