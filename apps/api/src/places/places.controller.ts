import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard.js';
import type { SessionUser } from '../auth/auth.service.js';
import { PlaceDto } from './place.dto.js';
import { PlacesService } from './places.service.js';

@Controller()
@UseGuards(AuthGuard)
export class PlacesController {
  constructor(private readonly places: PlacesService) {}

  @Get('favorites')
  favorites(@CurrentUser() user: SessionUser) {
    return this.places.listFavorites(user.id);
  }

  @Post('favorites')
  addFavorite(@CurrentUser() user: SessionUser, @Body() dto: PlaceDto) {
    return this.places.addFavorite(user.id, dto);
  }

  @Delete('favorites/:id')
  @HttpCode(204)
  async removeFavorite(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.places.removeFavorite(user.id, id);
  }

  @Get('recent')
  recent(@CurrentUser() user: SessionUser) {
    return this.places.listRecent(user.id);
  }

  @Post('recent')
  @HttpCode(204)
  async touchRecent(@CurrentUser() user: SessionUser, @Body() dto: PlaceDto) {
    await this.places.touchRecent(user.id, dto);
  }

  @Delete('recent')
  @HttpCode(204)
  async clearRecent(@CurrentUser() user: SessionUser) {
    await this.places.clearRecent(user.id);
  }
}
