import { useEffect, useState } from 'react';
import type { Recording } from './types/recording';
import './App.css';
import AddRecording from './components/AddRecording';
import RecordingPlayer from './components/RecordingPlayer';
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
 function handleRecordingAdded(recording: Recording) {
  setRecordings((previous) => {
    const exists = previous.some(
      (item) => item.id === recording.id
    );

    if (exists) return previous;

    return [...previous, recording].sort(
      (a, b) => a.title.localeCompare(b.title)
    );
  });

  setSelectedId(recording.id);
  setError('');
}
  return (
    <main>
      <h1>Apollo Mission Notes</h1>
      <p>Explore and annotate Apollo 11 audio recordings.</p>
      <AddRecording onAdded={handleRecordingAdded} />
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
            <RecordingPlayer
             key={selectedRecording.id}
             recording={selectedRecording}
            />
        )}
        </>
      )}
    </main>
  );
}

export default App;