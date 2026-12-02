import {
  rawAirQuality,
  rawForecast,
  rawGeocoding,
} from '../../test/fixtures/open-meteo.js';
import { mapAirQuality, mapForecast, mapPlaces } from './weather.mapper.js';

describe('weather.mapper', () => {
  it('maps the forecast into camelCase series', () => {
    const f = mapForecast(rawForecast);
    expect(f.current).toMatchObject({
      temperature: -4.5,
      apparentTemperature: -8.9,
      isDay: true,
      weatherCode: 2,
    });
    expect(f.hourly).toHaveLength(24);
    expect(f.hourly[0]).toEqual({
      time: '2026-12-02T00:00',
      temperature: -6,
      precipitationProbability: 0,
      weatherCode: 3,
      isDay: false,
    });
    expect(f.hourly[3].precipitationProbability).toBeNull();
    expect(f.daily).toHaveLength(7);
    expect(f.daily[0]).toMatchObject({
      date: '2026-12-02',
      sunrise: '2026-12-02T07:37',
      uvIndexMax: null,
    });
  });

  it('maps air quality and tolerates a missing block', () => {
    expect(mapAirQuality(rawAirQuality)).toEqual({
      europeanAqi: 37,
      usAqi: 69,
      pm10: 16.6,
      pm2_5: 13.6,
      ozone: 44,
      nitrogenDioxide: 21.8,
    });
    expect(mapAirQuality({})).toBeNull();
  });

  it('maps places and returns [] when Open-Meteo omits results', () => {
    expect(mapPlaces(rawGeocoding)[0]).toEqual({
      id: 703448,
      name: 'Kyiv',
      admin1: 'Kyiv City',
      country: 'Ukraine',
      countryCode: 'UA',
      latitude: 50.45466,
      longitude: 30.5238,
      timezone: 'Europe/Kyiv',
      population: 2952301,
    });
    expect(mapPlaces({})).toEqual([]);
  });
});
