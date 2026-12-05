import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  HttpCode,
} from '@nestjs/common';

import { AnnotationsService } from './annotations.service.js';

@Controller('recordings/:id/annotations')
export class AnnotationsController {
  constructor(
    private readonly annotationsService: AnnotationsService,
  ) {}

  @Get()
  findAll(@Param('id', ParseIntPipe) id: number) {
    return this.annotationsService.findAll(id);
  }

  @Post()
  create(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
  ) {
    return this.annotationsService.create(id, body);
  }

  @Delete(':annotationId')
  @HttpCode(204)
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @Param('annotationId', ParseIntPipe) annotationId: number,
  ) {
    await this.annotationsService.remove(id, annotationId);
  }
}