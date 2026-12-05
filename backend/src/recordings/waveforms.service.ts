import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { generateWaveform } from './waveform.js';

import { existsSync } from 'node:fs';
import {
  mkdir,
  readFile,
  writeFile,
  rename,
} from 'node:fs/promises';

import { join } from 'node:path';

@Injectable()
export class WaveformsService {
  private readonly logger = new Logger(WaveformsService.name);

  private readonly cacheDirectory = join(process.cwd(), 'cache');

  private readonly jobs = new Map<
    string,
    'processing' | 'failed'
  >();

  constructor(private readonly prisma: PrismaService) {}

  private async getSource(id: number) {
    const recording = await this.prisma.recording.findUnique({
      where: { id },
    });

    if (!recording) {
      throw new NotFoundException('Recording not found');
    }

   const match = recording.audioUrl.match(
  /^https:\/\/archive\.org\/download\/Apollo11Audio\/([A-Za-z0-9_-]+)\.(mp3|wav)$/i
);

    if (!match) {
      throw new BadRequestException('Unsupported audio source');
    }

  const cachePath = join(
  this.cacheDirectory,
  `${match[1]}.${match[2].toLowerCase()}.peaks.json`
);

    return { recording, cachePath };
  }

  async getWaveform(id: number) {
    const { cachePath } = await this.getSource(id);

    try {
      const content = await readFile(cachePath, 'utf8');

      const waveform = JSON.parse(content);

      return {
        status: 'ready',
        duration: waveform.duration,
        peaks: waveform.peaks,
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }

      return {
        status: this.jobs.get(cachePath) ?? 'not_started',
      };
    }
  }

  async startWaveform(id: number) {
    const { recording, cachePath } = await this.getSource(id);

    if (existsSync(cachePath)) {
      return { status: 'ready' };
    }

    if (this.jobs.get(cachePath) === 'processing') {
      return { status: 'processing' };
    }

    this.jobs.set(cachePath, 'processing');

    void this.processWaveform(recording.audioUrl, cachePath);

    return { status: 'processing' };
  }

  private async processWaveform(
    audioUrl: string,
    cachePath: string
  ) {
    try {
      const result = await generateWaveform(audioUrl);

      await mkdir(this.cacheDirectory, {
        recursive: true,
      });

      const temporaryPath = `${cachePath}.tmp`;

      await writeFile(
        temporaryPath,
        JSON.stringify(result)
      );

      await rename(temporaryPath, cachePath);

      this.jobs.delete(cachePath);

      this.logger.log(`Waveform generated: ${cachePath}`);
    } catch (error) {
      this.jobs.set(cachePath, 'failed');

      this.logger.error(
        `Waveform generation failed: ${String(error)}`
      );
    }
  }
}