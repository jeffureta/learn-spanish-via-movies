import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { extractTryCloudflareUrl, startCloudflareTunnel } from './tunnel';

class MockChildProcess extends EventEmitter {
  stdout = new EventEmitter();
  stderr = new EventEmitter();
  killed = false;

  kill() {
    this.killed = true;
    return true;
  }
}

describe('extractTryCloudflareUrl', () => {
  it('extracts a trycloudflare HTTPS URL from cloudflared output', () => {
    const log =
      '2026-12-25T21:00:00Z INF |  https://gentle-river-42.trycloudflare.com  |';
    expect(extractTryCloudflareUrl(log)).toBe(
      'https://gentle-river-42.trycloudflare.com'
    );
  });

  it('returns null when output contains no trycloudflare URL', () => {
    expect(extractTryCloudflareUrl('INF Starting tunnel...')).toBeNull();
  });
});

describe('startCloudflareTunnel', () => {
  it('resolves with the tunnel URL and kills the child on close()', async () => {
    const child = new MockChildProcess();
    const mockSpawn = vi.fn(() => child as unknown as ReturnType<typeof import('node:child_process').spawn>);

    const promise = startCloudflareTunnel(3001, { spawnImpl: mockSpawn, timeoutMs: 2000 });
    child.stderr.emit('data', Buffer.from('INF | https://swift-cloud-99.trycloudflare.com |\n'));

    const handle = await promise;
    expect(handle.url).toBe('https://swift-cloud-99.trycloudflare.com');
    expect(mockSpawn).toHaveBeenCalledWith(
      'cloudflared',
      ['tunnel', '--url', 'http://127.0.0.1:3001', '--no-autoupdate'],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );

    handle.close();
    expect(child.killed).toBe(true);
  });

  it('rejects cleanly when cloudflared is not installed (ENOENT)', async () => {
    const child = new MockChildProcess();
    const mockSpawn = vi.fn(() => child as unknown as ReturnType<typeof import('node:child_process').spawn>);

    const promise = startCloudflareTunnel(3001, { spawnImpl: mockSpawn, timeoutMs: 2000 });
    const err = Object.assign(new Error('spawn cloudflared ENOENT'), { code: 'ENOENT' });
    child.emit('error', err);

    await expect(promise).rejects.toThrow(/cloudflared/i);
  });

  it('rejects and kills child process on timeout', async () => {
    const child = new MockChildProcess();
    const mockSpawn = vi.fn(() => child as unknown as ReturnType<typeof import('node:child_process').spawn>);

    await expect(
      startCloudflareTunnel(3001, { spawnImpl: mockSpawn, timeoutMs: 30 })
    ).rejects.toThrow(/timed out/i);
    expect(child.killed).toBe(true);
  });
});
