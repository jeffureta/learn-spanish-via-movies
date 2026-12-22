import express from 'express';
import { downloadSubtitle, searchSubtitles } from './subtitleProxy.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/subtitles/search', async (req, res) => {
  const imdbId = String(req.query.imdbId ?? '');
  const provider = req.query.provider === 'wyzie' ? 'wyzie' : 'stremio';
  const apiKey = req.query.apiKey ? String(req.query.apiKey) : undefined;

  try {
    const result = await searchSubtitles({ imdbId, provider, apiKey });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Search failed' });
  }
});

app.get('/api/subtitles/download', async (req, res) => {
  const url = String(req.query.url ?? '');
  try {
    const text = await downloadSubtitle(url);
    res.type('text/plain; charset=utf-8').send(text);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Download failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Subtitle proxy listening on http://localhost:${PORT}`);
});
