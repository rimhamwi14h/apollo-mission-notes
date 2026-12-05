import { Module } from '@nestjs/common';
import { RecordingsController } from './recordings.controller.js';
import { RecordingsService } from './recordings.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { WaveformsService } from './waveforms.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [RecordingsController],
  providers: [
    RecordingsService,
    WaveformsService,
  ],
})
export class RecordingsModule {}