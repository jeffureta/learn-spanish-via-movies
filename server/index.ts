import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp, getLanUrls } from './app.ts';
import { formatStartupBanner, selectPrimaryLanUrl } from './terminalQr.ts';
import { startCloudflareTunnel, type TunnelHandle } from './tunnel.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const staticDir = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';

const app = createApp({ staticDir });
let activeTunnel: TunnelHandle | null = null;

function cleanupTunnel() {
  if (activeTunnel) {
    activeTunnel.close();
    activeTunnel = null;
  }
}

process.on('SIGINT', () => {
  cleanupTunnel();
  process.exit(0);
});

process.on('SIGTERM', () => {
  cleanupTunnel();
  process.exit(0);
});

app.listen(PORT, HOST, () => {
  const lanUrls = getLanUrls(PORT);
  const primaryUrl = selectPrimaryLanUrl(PORT);
  const disableQr = process.env.NO_QR === '1';
  const disableTunnel = process.env.NO_TUNNEL === '1';

  const boot = async () => {
    let publicUrl: string | null = null;
    let tunnelNote: string | undefined;

    if (!disableTunnel) {
      try {
        activeTunnel = await startCloudflareTunnel(PORT);
        publicUrl = activeTunnel.url;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        tunnelNote = `HTTPS tunnel unavailable (${message}); falling back to LAN.`;
      }
    }

    const banner = await formatStartupBanner({
      port: PORT,
      lanUrls,
      primaryUrl,
      publicUrl,
      tunnelNote,
      disableQr,
    });
    console.log(banner);
  };

  void boot().catch(() => {
    console.log(`Server listening on http://localhost:${PORT}`);
    for (const url of lanUrls) {
      console.log(`  ${url}`);
    }
  });
});
