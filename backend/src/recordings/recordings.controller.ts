import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  HttpCode,
} from '@nestjs/common';

import { RecordingsService } from './recordings.service.js';
import { WaveformsService } from './waveforms.service.js';

@Controller('recordings')
export class RecordingsController {
  constructor(
    private readonly recordingsService: RecordingsService,
    private readonly waveformsService: WaveformsService,
  ) {}

  @Get()
  async findAll() {
    return this.recordingsService.findAll();
  }

  @Post()
  async create(@Body() body: unknown) {
    return this.recordingsService.create(body);
  }

  @Get(':id/peaks')
  async getWaveform(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.waveformsService.getWaveform(id);
  }

  @Post(':id/peaks')
  @HttpCode(200)
  async startWaveform(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.waveformsService.startWaveform(id);
  }
}