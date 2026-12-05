# Apollo Mission Notes

A web application for exploring long Apollo 11 mission recordings and keeping timestamped notes for documentary research.

## Run locally

### Prerequisites

- Node.js and npm (development environment: Node.js 26.8.2).
- Docker with Docker Compose, running before startup.
- FFmpeg available on your PATH (`ffmpeg -version`).
- Internet access to the Internet Archive audio collection.

### First-time installation

From the repository root:

```sh
npm ci
npm run setup
```

### Start the application

```sh
npm start
```

This command prepares the local environment, starts PostgreSQL, generates Prisma Client, applies migrations, seeds recording metadata, and starts the backend and frontend.

Open http://localhost:5173 (frontend). The API runs on http://localhost:3001, and PostgreSQL is exposed locally on port 5433. The Vite development proxy forwards `/api` requests to NestJS.

To stop the development servers, press Ctrl+C. To stop the database without removing its data, run `docker compose stop db`. Do not remove the database volume if you want to keep your notes.

## Audio source and usage

The public-domain recordings are available at [NASA Apollo 11 Audio on Internet Archive](https://archive.org/details/Apollo11Audio). No MP3 files are included in this repository.

1. Select an existing recording, or paste a direct Apollo 11 MP3 URL in **Add a new recording**. For example:
   `https://archive.org/download/Apollo11Audio/160-AAA.mp3`
2. Optionally enter a title, then click **Add recording**. The browser reads the audio duration automatically.
3. Press play. The audio streams directly from Internet Archive. Waveform generation may take longer on first use; playback does not wait for it.
4. Once the waveform is ready, use the zoom selector and click the waveform to navigate.
5. Mark the current time, optionally mark an end time, enter a title and comment, and save the annotation.
6. Select a saved annotation to jump to its timestamp. Notes are saved in PostgreSQL and can be retrieved after restarting the app.
7. Optionally enable automatic quiet-section skipping or download the selected recording's annotations as CSV.

## Architecture

- **Frontend:** React, TypeScript, Vite, native HTML audio and WaveSurfer.js.
- **Backend:** NestJS REST API for recording metadata, annotations and waveform processing.
- **Persistence:** PostgreSQL, Prisma ORM, schema migrations and a Docker volume.
- **Signal processing:** FFmpeg decodes audio in a child process. The backend processes chunks of mono PCM audio at 8 kHz, retaining minimum and maximum amplitudes for each 50 ms window. Peaks are cached as JSON on disk and supplied to WaveSurfer.js rather than decoding the entire MP3 in the browser.

Audio playback is independent of the waveform generation job. The frontend polls the waveform endpoint until processing completes. Adding a recording stores its URL and metadata, not its audio content.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Backend health check |
| GET | `/recordings` | List recordings |
| POST | `/recordings` | Register a recording |
| GET | `/recordings/:id/peaks` | Get waveform data or status |
| POST | `/recordings/:id/peaks` | Request waveform generation |
| GET | `/recordings/:id/annotations` | List annotations |
| POST | `/recordings/:id/annotations` | Create an annotation |
| DELETE | `/recordings/:id/annotations/:annotationId` | Delete an annotation |

## Build and troubleshooting

From the repository root:

```sh
npm --prefix backend run build
npm --prefix frontend run build
```

- If the backend cannot reach PostgreSQL, check Docker and `docker compose ps`.
- If port 3001 or 5173 is occupied, stop the previous development server before restarting.
- If waveform generation fails, verify FFmpeg and Internet Archive connectivity, then retry generation.
- Waveform generation requires processing the complete source once. Cached results avoid repeated processing. The cache is generated locally and is not committed.
- Quiet-section detection uses an amplitude threshold, not speech recognition. It can miss noisy pauses or skip low-volume speech; it is disabled by default and does not change original timestamps.

See [REPORT.md](REPORT.md) for design decisions, validation results and limitations.
