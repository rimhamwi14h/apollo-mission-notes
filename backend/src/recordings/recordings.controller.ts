import { Controller, Get } from '@nestjs/common';
import { RecordingsService } from './recordings.service.js';

@Controller('recordings')
export class RecordingsController {
  constructor(
    private readonly recordingsService: RecordingsService
  ) {}

  @Get()
  async findAll() {
    return this.recordingsService.findAll();
  }
}