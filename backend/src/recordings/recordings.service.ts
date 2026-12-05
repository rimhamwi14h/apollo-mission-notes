import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';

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

  async create(body: unknown) {
    if (!body || typeof body !== 'object') {
      throw new BadRequestException('Invalid recording');
    }

    const { audioUrl, title, duration } =
      body as Record<string, unknown>;

    if (typeof audioUrl !== 'string') {
      throw new BadRequestException('Audio URL is required');
    }

    const match = audioUrl.match(
  /^https:\/\/archive\.org\/download\/Apollo11Audio\/([A-Za-z0-9_-]+)\.(mp3|wav)$/i
   );

    if (!match) {
      throw new BadRequestException(
        'Please provide a valid Apollo 11 MP3 URL'
      );
    }

    if (
      typeof duration !== 'number' ||
      !Number.isFinite(duration) ||
      duration <= 0
    ) {
      throw new BadRequestException('Invalid audio duration');
    }

    if (
      title !== undefined &&
      (typeof title !== 'string' || title.length > 200)
    ) {
      throw new BadRequestException('Invalid title');
    }

    const recordingTitle =
      typeof title === 'string' && title.trim()
        ? title.trim()
        : `Apollo 11 — ${match[1]}`;

    return this.prisma.recording.upsert({
      where: { audioUrl },
      update: {},
      create: {
        title: recordingTitle,
        audioUrl,
        duration,
      },
    });
  }
}