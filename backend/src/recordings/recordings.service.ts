import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class RecordingsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.recording.findMany({
      orderBy: {
        title: 'asc',
      },
    });
  }
}