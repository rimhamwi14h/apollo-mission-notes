import { useState, type FormEvent } from 'react';
import type { Recording } from '../types/recording';

interface Props {
  onAdded: (recording: Recording) => void;
}

function getAudioDuration(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = new Audio();

    audio.preload = 'metadata';

    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error('Audio loading timed out'));
    }, 30000);

    function cleanup() {
      clearTimeout(timeout);

      audio.onloadedmetadata = null;
      audio.onerror = null;

      audio.removeAttribute('src');
      audio.load();
    }

    audio.onloadedmetadata = () => {
      const duration = audio.duration;

      cleanup();

      if (!Number.isFinite(duration) || duration <= 0) {
        reject(new Error('Invalid audio duration'));
        return;
      }

      resolve(duration);
    };

    audio.onerror = () => {
      cleanup();
      reject(new Error('Unable to access the audio URL'));
    };

    audio.src = url;
  });
}

export default function AddRecording({ onAdded }: Props) {
  const [audioUrl, setAudioUrl] = useState('');
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError('');
    setLoading(true);

    try {
      const url = audioUrl.trim().replace(
        'https://archive.org/details/Apollo11Audio/',
        'https://archive.org/download/Apollo11Audio/'
      );

      const validUrl =
  /^https:\/\/archive\.org\/download\/Apollo11Audio\/[A-Za-z0-9_-]+\.(mp3|wav)$/i;
      if (!validUrl.test(url)) {
        throw new Error(
          'Please enter a direct Apollo 11 MP3 or WAV link'
        );
      }

      const duration = await getAudioDuration(url);

      const response = await fetch('/api/recordings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          audioUrl: url,
          title: title.trim(),
          duration,
        }),
      });

      if (!response.ok) {
        const data = await response.json();

        throw new Error(
          data.message || 'Unable to add recording'
        );
      }

      const recording: Recording = await response.json();

      onAdded(recording);

      setAudioUrl('');
      setTitle('');
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to add recording'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      className="add-recording"
      onSubmit={handleSubmit}
    >
      <h2>Add a new recording</h2>

      <label htmlFor="audio-url">Audio URL</label>

      <input
        id="audio-url"
        type="url"
        value={audioUrl}
        onChange={(event) =>
          setAudioUrl(event.target.value)
        }
        placeholder="https://archive.org/download/..."
        required
        disabled={loading}
      />

      <label htmlFor="recording-title">
        Recording title (optional)
      </label>

      <input
        id="recording-title"
        value={title}
        onChange={(event) =>
          setTitle(event.target.value)
        }
        placeholder="Apollo 11 mission recording"
        maxLength={200}
        disabled={loading}
      />

      <button type="submit" disabled={loading}>
        {loading ? 'Loading audio metadata...' : '+ Add recording'}
      </button>

      {error && <p role="alert">{error}</p>}
    </form>
  );
}