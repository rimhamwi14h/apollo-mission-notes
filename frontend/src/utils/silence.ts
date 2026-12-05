export interface SilenceRange {
  start: number;
  end: number;
}

export function detectSilence(
  peaks: number[],
  threshold = 0.03,
  minimumDuration = 2,
): SilenceRange[] {
  const ranges: SilenceRange[] = [];

  const windowDuration = 0.05;

  let silenceStart: number | null = null;

  for (let i = 0; i + 1 < peaks.length; i += 2) {
    const time = (i / 2) * windowDuration;

    const amplitude = Math.max(
      Math.abs(peaks[i]),
      Math.abs(peaks[i + 1])
    );

    if (amplitude < threshold) {
      if (silenceStart === null) {
        silenceStart = time;
      }
    } else {
      if (
        silenceStart !== null &&
        time - silenceStart >= minimumDuration
      ) {
        ranges.push({
          start: silenceStart,
          end: time,
        });
      }

      silenceStart = null;
    }
  }

  const totalDuration =
    Math.floor(peaks.length / 2) * windowDuration;

  if (
    silenceStart !== null &&
    totalDuration - silenceStart >= minimumDuration
  ) {
    ranges.push({
      start: silenceStart,
      end: totalDuration,
    });
  }

  return ranges;
}