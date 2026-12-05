import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { readFile } from 'node:fs/promises';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is missing');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

try {
  const recordings = JSON.parse(
    await readFile(
      new URL('./recordings.json', import.meta.url),
      'utf8',
    )
  );

  for (const recording of recordings) {
    const data = {
      title: recording.title,
      audioUrl: recording.audioUrl,
      duration: recording.duration,
      recordedAt: recording.recordedAt
        ? new Date(recording.recordedAt)
        : null,
    };

    await prisma.recording.upsert({
      where: { audioUrl: data.audioUrl },
      update: data,
      create: data,
    });
  }

  console.log('Recording seed completed');
} finally {
  await prisma.$disconnect();
}
