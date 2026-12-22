import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express, { type Express } from 'express';
import { downloadSubtitle, searchSubtitles } from './subtitleProxy.ts';

export interface CreateAppOptions {
  staticDir?: string;
}

export function getLanUrls(
  port: number,
  interfaces: NodeJS.Dict<os.NetworkInterfaceInfo[]> = os.networkInterfaces()
): string[] {
  const urls: string[] = [];
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.family === 'IPv4' && !entry.internal) {
        urls.push(`http://${entry.address}:${port}`);
      }
    }
  }
  return urls;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();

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

  if (options.staticDir && fs.existsSync(options.staticDir)) {
    const resolvedDir = path.resolve(options.staticDir);
    const indexHtml = path.join(resolvedDir, 'index.html');

    app.use(express.static(resolvedDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('App build not found. Run npm run build.');
      }
    });
  }

  return app;
}
