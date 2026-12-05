import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { RecordingsModule } from './recordings/recordings.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [RecordingsModule, PrismaModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}