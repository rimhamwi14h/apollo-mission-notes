import { spawn } from 'node:child_process';

export function generateWaveform(audioUrl: string) {
  return new Promise<{
    duration: number;
    peaks: number[][];
  }>((resolve, reject) => {
    const sampleRate = 8000;
    const windowSize = 400;

    const peaks: number[] = [];

    let min = 0;
    let max = 0;
    let count = 0;
    let totalSamples = 0;
    let remaining = Buffer.alloc(0);

   const ffmpeg = spawn('ffmpeg', [
  '-nostdin',
  '-v', 'error',
  '-progress', 'pipe:2',
  '-stats_period', '5',
  '-nostats',
  '-i', audioUrl,
  '-vn',
  '-ac', '1',
  '-ar', String(sampleRate),
  '-f', 's16le',
  '-acodec', 'pcm_s16le',
  'pipe:1',
]);

    ffmpeg.stdout.on('data', (chunk: Buffer) => {
      const buffer = Buffer.concat([remaining, chunk]);

      let i = 0;

      for (; i + 1 < buffer.length; i += 2) {
        const sample = buffer.readInt16LE(i) / 32768;

        min = Math.min(min, sample);
        max = Math.max(max, sample);

        count++;
        totalSamples++;

        if (count === windowSize) {
          peaks.push(
            Number(min.toFixed(3)),
            Number(max.toFixed(3))
          );

          min = 0;
          max = 0;
          count = 0;
        }
      }

      remaining = buffer.subarray(i);
    });

ffmpeg.stderr.on('data', (data) => {
  console.log(data.toString());
});

    ffmpeg.on('error', reject);

    ffmpeg.on('close', (code) => {
      if (code !== 0 || totalSamples === 0) {
        reject(new Error('Waveform generation failed'));
        return;
      }

      if (count > 0) {
        peaks.push(
          Number(min.toFixed(3)),
          Number(max.toFixed(3))
        );
      }

      resolve({
        duration: totalSamples / sampleRate,
        peaks: [peaks],
      });
    });
  });
}