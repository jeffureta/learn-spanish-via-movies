import type os from 'node:os';
import { describe, expect, it } from 'vitest';
import { formatStartupBanner, renderTerminalQr, selectPrimaryLanUrl } from './terminalQr';

function ipv4(address: string, internal = false): os.NetworkInterfaceInfo {
  return {
    address,
    netmask: '255.255.255.0',
    family: 'IPv4',
    mac: '00:00:00:00:00:00',
    internal,
    cidr: `${address}/24`,
  };
}

describe('selectPrimaryLanUrl', () => {
  it('prefers en0 IPv4 address over other interfaces', () => {
    const interfaces: NodeJS.Dict<os.NetworkInterfaceInfo[]> = {
      bridge100: [ipv4('10.0.0.5')],
      en0: [ipv4('192.168.1.42')],
    };

    expect(selectPrimaryLanUrl(3001, interfaces)).toBe('http://192.168.1.42:3001');
  });

  it('falls back to a private RFC1918 IPv4 address when en0 is absent', () => {
    const interfaces: NodeJS.Dict<os.NetworkInterfaceInfo[]> = {
      utun0: [ipv4('198.18.0.1')],
      wlan0: [ipv4('172.16.0.20')],
      lo0: [ipv4('127.0.0.1', true)],
    };

    expect(selectPrimaryLanUrl(3001, interfaces)).toBe('http://172.16.0.20:3001');
  });

  it('returns null when no external IPv4 addresses exist', () => {
    const interfaces: NodeJS.Dict<os.NetworkInterfaceInfo[]> = {
      lo0: [ipv4('127.0.0.1', true)],
    };

    expect(selectPrimaryLanUrl(3001, interfaces)).toBeNull();
  });
});

describe('renderTerminalQr', () => {
  it('renders ANSI solid black/white blocks with a 2-module white quiet zone', async () => {
    const qr = await renderTerminalQr('http://192.168.1.42:3001');
    const lines = qr.split('\n');

    expect(lines.length).toBeGreaterThan(20);
    expect(qr).not.toMatch(/[▀▄█]/);
    expect(qr).toContain('\x1b[40m  ');
    expect(qr).toContain('\x1b[47m  ');

    // Every line must reset ANSI colors at the end
    for (const line of lines) {
      expect(line.endsWith('\x1b[0m')).toBe(true);
    }

    // Top 2 and bottom 2 rows are purely white quiet zone (no black module background)
    for (const row of [...lines.slice(0, 2), ...lines.slice(-2)]) {
      expect(row).not.toContain('\x1b[40m');
      expect(row).toContain('\x1b[47m');
    }

    // Left and right edges have at least 2 white cells (4 spaces)
    const twoWhiteCells = '\x1b[47m  \x1b[47m  ';
    const twoWhiteCellsEnd = '\x1b[47m  \x1b[47m  \x1b[0m';
    for (const line of lines) {
      expect(line.startsWith(twoWhiteCells)).toBe(true);
      expect(line.endsWith(twoWhiteCellsEnd)).toBe(true);
    }
  });
});

describe('formatStartupBanner', () => {
  it('includes localhost, primary URL, ANSI QR code with blank-line spacing, and secondary LAN URLs', async () => {
    const banner = await formatStartupBanner({
      port: 3001,
      lanUrls: ['http://192.168.1.42:3001', 'http://10.0.0.5:3001'],
      primaryUrl: 'http://192.168.1.42:3001',
      disableQr: false,
    });

    expect(banner).toContain('http://localhost:3001');
    expect(banner).toContain('http://192.168.1.42:3001');
    expect(banner).toContain('http://10.0.0.5:3001');
    expect(banner).toContain('Scan to open on your phone');
    expect(banner).toContain('\x1b[40m  ');
    expect(banner).toContain('\n\n\x1b[47m');
    expect(banner).toContain('\x1b[0m\n\nOther LAN addresses:');
  });

  it('omits the QR code when disableQr is true', async () => {
    const banner = await formatStartupBanner({
      port: 3001,
      lanUrls: ['http://192.168.1.42:3001'],
      primaryUrl: 'http://192.168.1.42:3001',
      disableQr: true,
    });

    expect(banner).toContain('http://localhost:3001');
    expect(banner).toContain('http://192.168.1.42:3001');
    expect(banner).not.toContain('Scan to open on your phone');
  });

  it('degrades gracefully when no LAN URLs are available', async () => {
    const banner = await formatStartupBanner({
      port: 3001,
      lanUrls: [],
      primaryUrl: null,
      disableQr: false,
    });

    expect(banner).toContain('http://localhost:3001');
    expect(banner).not.toContain('Scan to open on your phone');
  });

  it('prefers publicUrl (HTTPS tunnel) for the QR code and lists LAN URLs separately', async () => {
    const banner = await formatStartupBanner({
      port: 3001,
      lanUrls: ['http://192.168.0.109:3001'],
      primaryUrl: 'http://192.168.0.109:3001',
      publicUrl: 'https://swift-cloud-99.trycloudflare.com',
      disableQr: false,
    });

    expect(banner).toContain('Scan to open on your phone (HTTPS): https://swift-cloud-99.trycloudflare.com');
    expect(banner).toContain('Local LAN addresses:');
    expect(banner).toContain('http://192.168.0.109:3001');
    expect(banner).toContain('\x1b[40m  ');
  });
});
