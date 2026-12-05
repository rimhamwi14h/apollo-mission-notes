import {
  useEffect,
  useState,
  type RefObject,
  type FormEvent,
} from 'react';

interface Annotation {
  id: number;
  title: string;
  comment: string;
  startTime: number;
  endTime: number | null;
}

interface Props {
  recordingId: number;
  recordingTitle: string;
  audioRef: RefObject<HTMLAudioElement | null>;
  onSeek: (time: number) => void;
}

function formatTime(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  return [h, m, s]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
}

export default function Annotations({
  recordingId,
  recordingTitle,
  audioRef,
  onSeek,
}: Props)  {
  const [annotations, setAnnotations] =
    useState<Annotation[]>([]);

  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');

  const [startTime, setStartTime] =
    useState<number | null>(null);

  const [endTime, setEndTime] =
    useState<number | null>(null);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const endpoint =
    `/api/recordings/${recordingId}/annotations`;

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(endpoint, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Cannot load annotations');
        }

        const data: Annotation[] = await response.json();

        if (!controller.signal.aborted) {
          setAnnotations(data);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Cannot load annotations');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    load();

    return () => controller.abort();
  }, [endpoint]);

  function markStart() {
    if (!audioRef.current) return;

    setStartTime(audioRef.current.currentTime);
    setEndTime(null);
    setError('');
  }

  function markEnd() {
    if (!audioRef.current || startTime === null) return;

    const time = audioRef.current.currentTime;

    if (time <= startTime) {
      setError('End must be after start');
      return;
    }

    setEndTime(time);
    setError('');
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (startTime === null || saving) return;

    setSaving(true);
    setError('');

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          comment,
          startTime,
          endTime,
        }),
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Cannot save annotation');
      }

      const saved: Annotation = await response.json();

      setAnnotations((previous) =>
        [...previous, saved].sort(
          (a, b) => a.startTime - b.startTime
        )
      );

      setTitle('');
      setComment('');
      setStartTime(null);
      setEndTime(null);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Save failed'
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: number) {
    if (!window.confirm('Delete this annotation?')) return;

    try {
      const response = await fetch(`${endpoint}/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Cannot delete annotation');
      }

      setAnnotations((previous) =>
        previous.filter((item) => item.id !== id)
      );
    } catch {
      setError('Cannot delete annotation');
    }
  }
  function exportAnnotations() {
  if (annotations.length === 0) return;

  function escapeCSV(value: string) {
    // Prevent spreadsheet formula injection
    const safeValue = /^[\s]*[=+\-@]|^[\t\r\n]/.test(value)
      ? "'" + value
      : value;

    return `"${safeValue.replace(/"/g, '""')}"`;
  }

  const headers = [
    'Recording',
    'Title',
    'Start Time',
    'End Time',
    'Comment',
  ];

  const rows = annotations.map((annotation) => [
    recordingTitle,
    annotation.title,
    formatTime(annotation.startTime),
    annotation.endTime !== null
      ? formatTime(annotation.endTime)
      : '',
    annotation.comment,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCSV).join(','))
    .join('\r\n');

  const blob = new Blob(
    ['\uFEFF', csvContent],
    { type: 'text/csv;charset=utf-8;' }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');

  link.href = url;
  link.download = `apollo-recording-${recordingId}-annotations.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

  return (
    <section>
      <h2>Annotations</h2>

      <div className="actions">
        <button onClick={markStart}>
          Mark current time / start
        </button>

        <button
          onClick={markEnd}
          disabled={startTime === null}
        >
          Mark end
        </button>

        <button onClick={() => setEndTime(null)}>
          Moment only
        </button>
      </div>

      <p>
        Start: {startTime === null ? '—' : formatTime(startTime)}
        {' | '}
        End: {endTime === null ? '—' : formatTime(endTime)}
      </p>

      <form onSubmit={save} className="annotation-form">
        <label htmlFor="annotation-title">Title</label>

        <input
          id="annotation-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          maxLength={200}
          placeholder="Annotation title"
        />

        <label htmlFor="annotation-comment">Comment</label>

        <textarea
          id="annotation-comment"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={5000}
          placeholder="What happened at this moment?"
        />

        <button
          type="submit"
          disabled={
            saving || loading ||
            startTime === null || !title.trim()
          }
        >
          {saving ? 'Saving...' : 'Save annotation'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}

      <div className="annotations-header">
  <h3>Saved annotations ({annotations.length})</h3>

  <button
    className="export-button"
    onClick={exportAnnotations}
    disabled={annotations.length === 0}
  >
    Download annotations (CSV)
  </button>
</div>
      {loading && <p>Loading annotations...</p>}

      {!loading && annotations.length === 0 && (
        <p>No annotations yet.</p>
      )}

      {annotations.map((annotation) => (
        <article className="annotation-card" key={annotation.id}>
          <h3>{annotation.title}</h3>

          <p>
            {formatTime(annotation.startTime)}
            {annotation.endTime !== null &&
              ` – ${formatTime(annotation.endTime)}`}
          </p>

          <p>{annotation.comment}</p>

          <div className="actions">
            <button onClick={() => onSeek(annotation.startTime)}>
              Jump to moment
            </button>

            <button onClick={() => remove(annotation.id)}>
              Delete
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}