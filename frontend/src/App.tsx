import { useEffect, useState } from 'react';
import type { Recording } from './types/recording';
import './App.css';

function App() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchRecordings() {
      try {
        const response = await fetch('/api/recordings');

        if (!response.ok) {
          throw new Error('Failed to retrieve recordings');
        }

        const data: Recording[] = await response.json();

        setRecordings(data);

        if (data.length > 0) {
          setSelectedId(data[0].id);
        }
      } catch {
        setError('Unable to load recordings');
      } finally {
        setLoading(false);
      }
    }

    fetchRecordings();
  }, []);

  const selectedRecording = recordings.find(
    (recording) => recording.id === selectedId
  );

  return (
    <main>
      <h1>Apollo Mission Notes</h1>
      <p>Explore and annotate Apollo 11 audio recordings.</p>

      {loading && <p>Loading recordings...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && recordings.length === 0 && (
        <p>No recordings available.</p>
      )}

      {recordings.length > 0 && (
        <>
          <label htmlFor="recording">Select a recording</label>

          <select
            id="recording"
            value={selectedId ?? ''}
            onChange={(event) =>
              setSelectedId(Number(event.target.value))
            }
          >
            {recordings.map((recording) => (
              <option key={recording.id} value={recording.id}>
                {recording.title}
              </option>
            ))}
          </select>

          {selectedRecording && (
            <section>
              <h2>{selectedRecording.title}</h2>

              <audio
                key={selectedRecording.id}
                src={selectedRecording.audioUrl}
                controls
                preload="metadata"
                onError={() => setError('Unable to play this audio')}
                onCanPlay={() => setError('')}
              />
            </section>
          )}
        </>
      )}
    </main>
  );
}

export default App;