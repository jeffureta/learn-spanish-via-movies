import os from 'node:os';
import QRCode from 'qrcode';

export interface StartupBannerOptions {
  port: number;
  lanUrls: string[];
  primaryUrl: string | null;
  publicUrl?: string | null;
  tunnelNote?: string;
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

const ANSI_BLACK_CELL = '\x1b[40m  ';
const ANSI_WHITE_CELL = '\x1b[47m  ';
const ANSI_RESET = '\x1b[0m';
const QUIET_ZONE_MODULES = 2;

export async function renderTerminalQr(url: string): Promise<string> {
  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const size = qr.modules.size;
  const data = qr.modules.data;
  const rows: string[] = [];

  for (let y = -QUIET_ZONE_MODULES; y < size + QUIET_ZONE_MODULES; y++) {
    let row = '';
    for (let x = -QUIET_ZONE_MODULES; x < size + QUIET_ZONE_MODULES; x++) {
      const inBounds = x >= 0 && y >= 0 && x < size && y < size;
      const isDark = inBounds && Boolean(data[y * size + x]);
      row += isDark ? ANSI_BLACK_CELL : ANSI_WHITE_CELL;
    }
    rows.push(`${row}${ANSI_RESET}`);
  }

  return rows.join('\n');
}

export async function formatStartupBanner(options: StartupBannerOptions): Promise<string> {
  const { port, lanUrls, primaryUrl, publicUrl = null, tunnelNote, disableQr = false } = options;
  const lines: string[] = [`Server listening on http://localhost:${port}`];

  const resolvedPrimary = primaryUrl ?? lanUrls[0] ?? null;
  const qrTarget = publicUrl ?? resolvedPrimary;

  if (!qrTarget) {
    if (tunnelNote) lines.push(tunnelNote);
    return lines.join('\n');
  }

  const label = publicUrl
    ? `Scan to open on your phone (HTTPS): ${publicUrl}`
    : `Scan to open on your phone (same Wi-Fi): ${qrTarget}`;

  const extraUrls = publicUrl
    ? lanUrls
    : lanUrls.filter((url) => url !== qrTarget);
  const extraLabel = publicUrl ? 'Local LAN addresses:' : 'Other LAN addresses:';

  if (disableQr) {
    if (tunnelNote) lines.push(tunnelNote);
    lines.push(publicUrl ? 'Open on your phone (HTTPS):' : 'Open on your phone (same Wi-Fi):');
    lines.push(`  ${qrTarget}`);
    for (const url of extraUrls) {
      lines.push(`  ${url}`);
    }
    return lines.join('\n');
  }

  if (tunnelNote) {
    lines.push(tunnelNote);
  }
  lines.push(label);
  lines.push('');
  try {
    const qr = await renderTerminalQr(qrTarget);
    lines.push(qr.trimEnd());
  } catch {
    lines.push('  (QR code unavailable; open the URL above manually)');
  }
  lines.push('');

  if (extraUrls.length > 0) {
    lines.push(extraLabel);
    for (const url of extraUrls) {
      lines.push(`  ${url}`);
    }
  }

  return lines.join('\n');
}
