import { Controller, Get, Header, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CoordsQuery, SearchQuery } from './weather.dto.js';
import { WeatherService } from './weather.service.js';

@Controller()
@Throttle({ default: { limit: 60, ttl: 60_000 } })
export class WeatherController {
  constructor(private readonly weather: WeatherService) {}

  @Get('places/search')
  @Header('Cache-Control', 'public, max-age=3600')
  search(@Query() { q, lang }: SearchQuery) {
    return this.weather.search(q, lang);
  }

  @Get('weather')
  @Header('Cache-Control', 'private, max-age=300')
  report(@Query() { lat, lon }: CoordsQuery) {
    return this.weather.report(lat, lon);
  }
}
