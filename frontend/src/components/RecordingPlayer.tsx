import { useEffect, useRef, useState } from 'react';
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
      <Annotations
       recordingId={recording.id}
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