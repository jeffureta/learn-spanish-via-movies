import os from 'node:os';
import QRCode from 'qrcode';

export interface StartupBannerOptions {
  port: number;
  lanUrls: string[];
  primaryUrl: string | null;
  disableQr?: boolean;
}

function isPrivateIpv4(address: string): boolean {
  const parts = address.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

export function selectPrimaryLanUrl(
  port: number,
  interfaces: NodeJS.Dict<os.NetworkInterfaceInfo[]> = os.networkInterfaces()
): string | null {
  const en0Entries = interfaces.en0 ?? [];
  const en0Ipv4 = en0Entries.find((entry) => entry.family === 'IPv4' && !entry.internal);
  if (en0Ipv4) {
    return `http://${en0Ipv4.address}:${port}`;
  }

  let fallback: string | null = null;
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.family === 'IPv4' && !entry.internal) {
        if (isPrivateIpv4(entry.address)) {
          return `http://${entry.address}:${port}`;
        }
        if (!fallback) {
          fallback = `http://${entry.address}:${port}`;
        }
      }
    }
  }
  return fallback;
}

export async function renderTerminalQr(url: string): Promise<string> {
  return QRCode.toString(url, { type: 'terminal', small: true });
}

export async function formatStartupBanner(options: StartupBannerOptions): Promise<string> {
  const { port, lanUrls, primaryUrl, disableQr = false } = options;
  const lines: string[] = [`Server listening on http://localhost:${port}`];

  const resolvedPrimary = primaryUrl ?? lanUrls[0] ?? null;
  if (!resolvedPrimary) {
    return lines.join('\n');
  }

  const secondaryUrls = lanUrls.filter((url) => url !== resolvedPrimary);

  if (disableQr) {
    lines.push('Open on your phone (same Wi-Fi):');
    lines.push(`  ${resolvedPrimary}`);
    for (const url of secondaryUrls) {
      lines.push(`  ${url}`);
    }
    return lines.join('\n');
  }

  lines.push(`Scan to open on your phone (same Wi-Fi): ${resolvedPrimary}`);
  try {
    const qr = await renderTerminalQr(resolvedPrimary);
    lines.push(qr.trimEnd());
  } catch {
    lines.push('  (QR code unavailable; open the URL above manually)');
  }

  if (secondaryUrls.length > 0) {
    lines.push('Other LAN addresses:');
    for (const url of secondaryUrls) {
      lines.push(`  ${url}`);
    }
  }

  return lines.join('\n');
}
