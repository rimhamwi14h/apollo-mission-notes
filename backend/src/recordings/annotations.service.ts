import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AnnotationsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getRecording(id: number) {
    const recording = await this.prisma.recording.findUnique({
      where: { id },
    });

    if (!recording) {
      throw new NotFoundException('Recording not found');
    }

    return recording;
  }

  async findAll(recordingId: number) {
    await this.getRecording(recordingId);

    return this.prisma.annotation.findMany({
      where: { recordingId },
      orderBy: { startTime: 'asc' },
    });
  }

  async create(recordingId: number, body: unknown) {
    const recording = await this.getRecording(recordingId);

    if (!body || typeof body !== 'object') {
      throw new BadRequestException('Invalid annotation');
    }

    const { title, comment, startTime, endTime } =
      body as Record<string, unknown>;

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      title.length > 200
    ) {
      throw new BadRequestException('Invalid title');
    }

    if (
      typeof comment !== 'string' ||
      comment.length > 5000
    ) {
      throw new BadRequestException('Invalid comment');
    }

    if (
      typeof startTime !== 'number' ||
      !Number.isFinite(startTime) ||
      startTime < 0 ||
      startTime > recording.duration
    ) {
      throw new BadRequestException('Invalid start time');
    }

    if (
      endTime != null &&
      (
        typeof endTime !== 'number' ||
        !Number.isFinite(endTime) ||
        endTime <= startTime ||
        endTime > recording.duration
      )
    ) {
      throw new BadRequestException('Invalid end time');
    }

    return this.prisma.annotation.create({
      data: {
        recordingId,
        title: title.trim(),
        comment: comment.trim(),
        startTime,
        endTime: typeof endTime === 'number' ? endTime : null,
      },
    });
  }

  async remove(recordingId: number, annotationId: number) {
    const result = await this.prisma.annotation.deleteMany({
      where: {
        id: annotationId,
        recordingId,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Annotation not found');
    }
  }
}