import { Module } from '@nestjs/common';
import { RecordingsController } from './recordings.controller.js';
import { RecordingsService } from './recordings.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { WaveformsService } from './waveforms.service.js';
import { AnnotationsController } from './annotations.controller.js';
import { AnnotationsService } from './annotations.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [
    RecordingsController,
    AnnotationsController,
  ],
  providers: [
    RecordingsService,
    WaveformsService,
    AnnotationsService,
  ],
})
export class RecordingsModule {}