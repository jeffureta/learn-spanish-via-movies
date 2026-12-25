import { spawn, type ChildProcess, type SpawnOptions } from 'node:child_process';

const TRY_CLOUDFLARE_RE = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i;

export interface TunnelHandle {
  url: string;
  close: () => void;
}

export type SpawnFn = (
  command: string,
  args: readonly string[],
  options: SpawnOptions
) => ChildProcess;

export interface TunnelOptions {
  spawnImpl?: SpawnFn;
  timeoutMs?: number;
}

export function extractTryCloudflareUrl(output: string): string | null {
  const match = output.match(TRY_CLOUDFLARE_RE);
  return match ? match[0] : null;
}

export function startCloudflareTunnel(
  port: number,
  options: TunnelOptions = {}
): Promise<TunnelHandle> {
  const spawnImpl = options.spawnImpl ?? spawn;
  const timeoutMs = options.timeoutMs ?? 12000;

  return new Promise<TunnelHandle>((resolve, reject) => {
    const child = spawnImpl(
      'cloudflared',
      ['tunnel', '--url', `http://127.0.0.1:${port}`, '--no-autoupdate'],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );

    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error(`Cloudflare tunnel timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    const handleOutput = (chunk: Buffer | string) => {
      if (settled) return;
      const url = extractTryCloudflareUrl(String(chunk));
      if (url) {
        settled = true;
        clearTimeout(timer);
        resolve({
          url,
          close: () => {
            child.kill();
          },
        });
      }
    };

    child.stdout?.on('data', handleOutput);
    child.stderr?.on('data', handleOutput);

    child.once('error', (err: NodeJS.ErrnoException) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err.code === 'ENOENT') {
        reject(new Error('cloudflared is not installed (run: brew install cloudflared)'));
      } else {
        reject(err);
      }
    });

    child.once('exit', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`cloudflared exited before providing a tunnel URL (code ${code ?? 'unknown'})`));
    });
  });
}
