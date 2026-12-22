import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, getLanUrls } from './app';

let server: Server | null = null;

afterEach(async () => {
  if (server) {
    await new Promise<void>((resolve) => server?.close(() => resolve()));
    server = null;
  }
});

async function startTestServer(staticDir?: string): Promise<string> {
  const app = createApp({ staticDir });
  server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to resolve test server address');
  }
  return `http://127.0.0.1:${addr.port}`;
}

describe('getLanUrls', () => {
  it('returns only non-internal IPv4 URLs with the given port', () => {
    const mockInterfaces: NodeJS.Dict<os.NetworkInterfaceInfo[]> = {
      lo0: [
        { address: '127.0.0.1', netmask: '255.0.0.0', family: 'IPv4', mac: '00:00:00:00:00:00', internal: true, cidr: '127.0.0.1/8' },
      ],
      en0: [
        { address: 'fe80::1', netmask: 'ffff::', family: 'IPv6', mac: 'aa:bb:cc:dd:ee:ff', internal: false, cidr: 'fe80::1/64', scopeid: 1 },
        { address: '192.168.1.42', netmask: '255.255.255.0', family: 'IPv4', mac: 'aa:bb:cc:dd:ee:ff', internal: false, cidr: '192.168.1.42/24' },
      ],
      bridge100: [
        { address: '10.0.0.5', netmask: '255.255.255.0', family: 'IPv4', mac: '11:22:33:44:55:66', internal: false, cidr: '10.0.0.5/24' },
      ],
    };

    expect(getLanUrls(3001, mockInterfaces)).toEqual([
      'http://192.168.1.42:3001',
      'http://10.0.0.5:3001',
    ]);
  });

  it('returns an empty array when no external IPv4 addresses exist', () => {
    expect(getLanUrls(3001, {})).toEqual([]);
  });
});

describe('createApp', () => {
  it('serves /api/health', async () => {
    const baseUrl = await startTestServer();
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it('serves static files and SPA fallback when staticDir exists, while keeping unknown /api routes 404', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lsvm-app-'));
    try {
      fs.writeFileSync(path.join(tmpDir, 'index.html'), '<!doctype html><div id="root">SPA</div>');
      fs.writeFileSync(
        path.join(tmpDir, 'manifest.webmanifest'),
        JSON.stringify({ name: 'Learn Spanish via Movies' })
      );

      const baseUrl = await startTestServer(tmpDir);

      const manifestRes = await fetch(`${baseUrl}/manifest.webmanifest`);
      expect(manifestRes.status).toBe(200);
      expect(await manifestRes.json()).toEqual({ name: 'Learn Spanish via Movies' });

      const spaRes = await fetch(`${baseUrl}/study/scene-1`);
      expect(spaRes.status).toBe(200);
      expect(await spaRes.text()).toContain('SPA');

      const api404 = await fetch(`${baseUrl}/api/does-not-exist`);
      expect(api404.status).toBe(404);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
