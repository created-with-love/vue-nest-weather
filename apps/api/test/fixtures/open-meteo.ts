import type {
  RawAirQuality,
  RawForecast,
  RawGeocoding,
} from '../../src/weather/weather.mapper.js';

const hours = Array.from(
  { length: 24 },
  (_, i) => `2026-12-02T${String(i).padStart(2, '0')}:00`,
);
const days = Array.from({ length: 7 }, (_, i) => `2026-12-0${i + 2}`);

export const rawForecast: RawForecast = {
  latitude: 50.45,
  longitude: 30.52,
  timezone: 'Europe/Kyiv',
  utc_offset_seconds: 7200,
  elevation: 169,
  current: {
    time: '2026-12-02T12:15',
    temperature_2m: -4.5,
    apparent_temperature: -8.9,
    relative_humidity_2m: 56,
    precipitation: 0,
    weather_code: 2,
    is_day: 1,
    cloud_cover: 78,
    pressure_msl: 1034.7,
    wind_speed_10m: 7,
    wind_gusts_10m: 19.4,
    wind_direction_10m: 258,
  },
  hourly: {
    time: hours,
    temperature_2m: hours.map((_, i) => -6 + i * 0.25),
    precipitation_probability: hours.map((_, i) => (i === 3 ? null : i)),
    weather_code: hours.map(() => 3),
    is_day: hours.map((_, i) => (i >= 8 && i < 16 ? 1 : 0)),
  },
  daily: {
    time: days,
    weather_code: days.map(() => 71),
    temperature_2m_max: days.map(() => -1),
    temperature_2m_min: days.map(() => -9),
    precipitation_sum: days.map(() => 1.2),
    precipitation_probability_max: days.map(() => 40),
    sunrise: days.map((d) => `${d}T07:37`),
    sunset: days.map((d) => `${d}T15:53`),
    uv_index_max: days.map(() => null),
    wind_speed_10m_max: days.map(() => 14),
  },
};

export const rawAirQuality: RawAirQuality = {
  current: {
    european_aqi: 37,
    us_aqi: 69,
    pm10: 16.6,
    pm2_5: 13.6,
    ozone: 44,
    nitrogen_dioxide: 21.8,
  },
};

export const rawGeocoding: RawGeocoding = {
  results: [
    {
      id: 703448,
      name: 'Kyiv',
      latitude: 50.45466,
      longitude: 30.5238,
      country: 'Ukraine',
      country_code: 'UA',
      admin1: 'Kyiv City',
      timezone: 'Europe/Kyiv',
      population: 2952301,
    },
  ],
};
