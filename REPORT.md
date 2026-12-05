# Apollo Mission Notes — Technical report

## Scope and additions

The application supports direct playback of long Apollo 11 recordings, waveform overview and zoom, timestamped moment and passage annotations, and persistent retrieval with navigation to saved timestamps. I chose three practical extensions: dynamic registration of multiple recordings through a URL with automatic duration detection, optional quiet-section skipping, and CSV export of notes. These help the documentary maker move between recordings, reduce review time, and reuse her notes outside the application. Quiet-section skipping changes only the playback position, so original annotation timestamps remain valid.

I did not build transcript synchronisation, collaborative editing, authentication, or cloud deployment. These would increase the scope and require further design and testing. I prioritised a usable local workflow and reliable core functionality.

## Technical decisions

I chose React and TypeScript for the interface, NestJS for a modular REST API, and Prisma with PostgreSQL for persistent relational data. A recording has many annotations; each annotation stores its recording ID, title, comment, start time, and optional end time. A unique audio URL prevents duplicate recordings. Backend validation rejects invalid titles, URLs and timestamps. Docker Compose provides a reproducible local database with a persistent volume.

Native HTML audio retrieves the recording directly from Internet Archive, avoiding an application-level full-file download and unnecessary backend bandwidth. HTTP Range support on the audio host enables seeking without requiring the complete file first. The waveform uses a separate processing path: FFmpeg streams mono PCM at 8 kHz to the backend, which retains minimum and maximum amplitudes in 50 ms windows. For three hours of 44.1 kHz mono Float32 audio, a full decoded buffer would be about 1.9 GB; the compact peak representation is much smaller. WaveSurfer.js renders the peaks using the same media element. A lightweight in-memory job tracker prevents duplicate processing within one backend instance, while disk caching preserves completed waveforms. The frontend polls for readiness, allowing playback during processing.

Quiet-section detection groups consecutive windows below a fixed amplitude threshold (0.03) for at least two seconds. It is optional and is not equivalent to detecting speech. CSV export is generated from annotations already loaded in React, without another server request.

## Validation on a long recording

I manually tested the application on Apollo 11 recording `155-AAA.mp3` ([Internet Archive source](https://archive.org/details/Apollo11Audio/155-AAA.mp3)). Its displayed duration was **3 h 12 min 14 s**.

- **Playback:** Audio playback and seeking directly to 02:30:00 passed. Playback started within approximately one second in my manual test. HTTP Range responses were not independently verified.
- **Waveform:** Initial generation took approximately three minutes. The full waveform was displayed successfully, and zooming in and out worked. Cached waveform loading time was not measured.
- **Annotations:** Creating moments and passages, jumping to saved annotations, and retrieving annotations after restarting the application all passed.
- **Extensions:** Adding multiple recordings, preventing duplicate registrations, automatic silence skipping, and downloading annotations as CSV all passed.
- **Reproducibility:** The backend and frontend builds and the `npm start` command passed. A fresh-clone installation was not separately verified.

## Limitations and next steps

The app depends on Internet Archive availability and local FFmpeg installation. First-time waveform generation must process the entire recording and depends on network throughput; the job tracker is in memory and is not a durable queue. Browser-reported duration is not independently verified by the backend. The fixed amplitude threshold can misclassify quiet speech or noisy pauses. With more time, I would add automated integration tests, stronger URL and media verification, processing timeouts and concurrency limits, adaptive silence detection, and transcript alignment.
