# Learn Spanish via Movies

A lightweight, local-first web app that helps English speakers learn Spanish through movie context.

## Features
- **Load Subtitles by IMDb ID or Upload `.srt`**: Zero-key search via Stremio OpenSubtitles v3 (default), optional Wyzie Subs API key, or manual `.srt` upload.
- **Dialect & FPS Awareness**: Detects Latin American vs. Castilian Spain tags and displays `fpsMilli` (e.g., `23.976 fps`) to keep captions in sync.
- **Automatic Scene Segmentation**: Cuts movies into scenes using configurable silence gaps (default `10s`) with manual **split**, **merge**, and **rename** controls.
- **3-Stage Mastery Progression**:
  1. English audio + Spanish subtitles
  2. Spanish dub + English subtitles
  3. Spanish dub only
- **Phrasebook & Export/Import**: Save Spanish word chunks with their English context and timestamps to `localStorage`, with JSON export/import.
- **Optional Local Video Player**: Load a local movie file (`.mp4` / `.webm`) to jump straight to scenes with toggleable `ES + EN` subtitle overlays and sync offset adjustment.

## Getting Started

```bash
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Subtitle proxy API: `http://localhost:3001`

## Testing & Build

```bash
npm test
npm run build
```

Built with TypeScript, React, Vite, Express, and Vitest using Test-Driven Development (TDD).
