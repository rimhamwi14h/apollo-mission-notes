import { useEffect, useRef, useState } from 'react';
import { detectSilence } from '../utils/silence';
import WaveSurfer from 'wavesurfer.js';
import type { Recording } from '../types/recording';
import Annotations from './Annotations';
type WaveformData = {
  status: 'ready';
  duration: number;
  peaks: number[][];
};

type WaveformResponse =
  | WaveformData
  | { status: 'processing' | 'not_started' | 'failed' };

export default function RecordingPlayer({
  recording,
}: {
  recording: Recording;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WaveSurfer | null>(null);

  const [waveform, setWaveform] =
    useState<WaveformData | null>(null);

  const [status, setStatus] = useState('Loading waveform...');
  const [ready, setReady] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [attempt, setAttempt] = useState(0);

  const endpoint = `/api/recordings/${recording.id}/peaks`;
  const [autoSkipSilence, setAutoSkipSilence] = useState(false);
const [silenceCount, setSilenceCount] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let started = false;

    async function poll() {
      try {
        const response = await fetch(endpoint, {
          signal: controller.signal,
          cache: 'no-store',
        });

        if (!response.ok) {
          throw new Error('Unable to retrieve waveform');
        }

        const data: WaveformResponse = await response.json();

        if (controller.signal.aborted) return;

        if (data.status === 'ready') {
          setWaveform(data);
          setStatus('Waveform ready');
          return;
        }

        if (
          data.status === 'not_started' ||
          (data.status === 'failed' && attempt > 0 && !started)
        ) {
          if (started) throw new Error('Generation did not start');

          started = true;

          const result = await fetch(endpoint, {
            method: 'POST',
            signal: controller.signal,
          });

          if (!result.ok) {
            throw new Error('Unable to start generation');
          }
        } else if (data.status === 'failed') {
          setStatus('Waveform generation failed');
          return;
        }

        if (controller.signal.aborted) return;

        setStatus('Generating waveform... You can still listen.');

        timer = setTimeout(poll, 3000);
      } catch {
        if (!controller.signal.aborted) {
          setStatus('Unable to load waveform');
        }
      }
    }

    poll();

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [endpoint, attempt]);

  useEffect(() => {
    if (!waveform || !audioRef.current || !containerRef.current) {
      return;
    }

    const ws = WaveSurfer.create({
      container: containerRef.current,
      media: audioRef.current,
      peaks: waveform.peaks,
      duration: waveform.duration,
      waveColor: '#94a3b8',
      progressColor: '#2563eb',
      cursorColor: '#ef4444',
      height: 110,
      normalize: true,
      autoScroll: true,
      autoCenter: true,
      minPxPerSec: 0,
    });

    wsRef.current = ws;

    ws.on('ready', () => setReady(true));

    ws.on('error', () => {
      setStatus('Waveform player error');
    });

    return () => {
      ws.destroy();
      wsRef.current = null;
    };
  }, [waveform]);

  function changeZoom(value: number) {
    setZoom(value);
    wsRef.current?.zoom(value);
  }
  function skipQuietSection() {
  if (!waveform || !audioRef.current) return;

  const peaks = waveform.peaks[0];
  const windowDuration = 0.05;
  const threshold = 0.03;

  let index = Math.floor(
    audioRef.current.currentTime / windowDuration
  ) * 2;

  function amplitude(i: number) {
    return Math.max(
      Math.abs(peaks[i]),
      Math.abs(peaks[i + 1])
    );
  }

  if (index >= peaks.length - 1) return;

  if (amplitude(index) >= threshold) {
    setStatus('Current section is not quiet');
    return;
  }

  while (
    index < peaks.length - 1 &&
    amplitude(index) < threshold
  ) {
    index += 2;
  }

  if (index >= peaks.length - 1) {
    setStatus('No further active audio found');
    return;
  }

  const nextTime = (index / 2) * windowDuration;

  if (ready && wsRef.current) {
    wsRef.current.setTime(nextTime);
  } else {
    audioRef.current.currentTime = nextTime;
  }

  setStatus('Skipped to next active audio section');
}
useEffect(() => {
  const audio = audioRef.current;

  if (!waveform || !audio) return;

  const ranges = detectSilence(
    waveform.peaks[0],
    0.03,
    2
  );

  setSilenceCount(ranges.length);

  if (!autoSkipSilence) return;

  function handleTimeUpdate() {
    if (!audio || audio.paused || audio.seeking) {
      return;
    }

    const currentTime = audio.currentTime;

    const silence = ranges.find(
      (range) =>
        currentTime >= range.start + 0.2 &&
        currentTime < range.end - 0.2
    );

    if (silence) {
      const target = Math.min(
        silence.end - 0.2,
        audio.duration
      );

      if (
        Number.isFinite(target) &&
        target > currentTime + 0.05
      ) {
        audio.currentTime = target;
      }
    }
  }

  audio.addEventListener(
    'timeupdate',
    handleTimeUpdate
  );

  return () => {
    audio.removeEventListener(
      'timeupdate',
      handleTimeUpdate
    );
  };
}, [waveform, autoSkipSilence]);
  return (
    <section>
      <h2>{recording.title}</h2>

      <audio
        ref={audioRef}
        src={recording.audioUrl}
        controls
        preload="metadata"
        onError={() => setStatus('Audio playback failed')}
      />

      <h3>Audio waveform</h3>

      <p>{status}</p>

      <div ref={containerRef} className="waveform" />

      {!waveform && (
        <button onClick={() => setAttempt((value) => value + 1)}>
          Retry waveform
        </button>
      )}

      <label htmlFor="zoom">Waveform zoom</label>

      <select
        id="zoom"
        value={zoom}
        disabled={!ready}
        onChange={(event) =>
          changeZoom(Number(event.target.value))
        }
      >
        <option value={0}>Full recording</option>
        <option value={0.5}>Low zoom</option>
        <option value={2}>Medium zoom</option>
        <option value={10}>High zoom</option>
        <option value={20}>Detailed zoom</option>
      </select>
      <button
       onClick={skipQuietSection}
       disabled={!waveform}
       >
       Skip quiet section
      </button>
      <div className="silence-control">
  <h3>Smart playback</h3>

  <label className="silence-toggle">
    <input
      type="checkbox"
      checked={autoSkipSilence}
      disabled={!waveform}
      onChange={(event) =>
        setAutoSkipSilence(event.target.checked)
      }
    />

    Automatically skip silence
  </label>

  {waveform && (
    <p>
      {silenceCount} quiet sections detected
    </p>
  )}

  <small>
    Skip quiet sections while preserving the original
    recording and annotation timestamps.
  </small>
</div>
      <Annotations
  recordingId={recording.id}
  recordingTitle={recording.title}
  audioRef={audioRef}
  onSeek={(time) => {
    if (ready && wsRef.current) {
      wsRef.current.setTime(time);
    } else if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  }}
/>
    </section>
  );
}