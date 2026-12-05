import { generateWaveform } from '../src/recordings/waveform.ts';
import { mkdir, writeFile } from 'node:fs/promises';

const audioUrl =
  'https://archive.org/download/Apollo11Audio/160-AAA.mp3';

console.log('Generating waveform...');

const result = await generateWaveform(audioUrl);

await mkdir('cache', { recursive: true });

await writeFile(
  'cache/160-AAA.peaks.json',
  JSON.stringify(result)
);

console.log('Waveform generated successfully');
console.log('Duration:', result.duration);
console.log('Number of peaks:', result.peaks[0].length);