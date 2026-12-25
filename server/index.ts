import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp, getLanUrls } from './app.ts';
import { formatStartupBanner, selectPrimaryLanUrl } from './terminalQr.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const staticDir = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';

const app = createApp({ staticDir });

app.listen(PORT, HOST, () => {
  const lanUrls = getLanUrls(PORT);
  const primaryUrl = selectPrimaryLanUrl(PORT);
  const disableQr = process.env.NO_QR === '1';

  void formatStartupBanner({ port: PORT, lanUrls, primaryUrl, disableQr })
    .then((banner) => {
      console.log(banner);
    })
    .catch(() => {
      console.log(`Server listening on http://localhost:${PORT}`);
      for (const url of lanUrls) {
        console.log(`  ${url}`);
      }
    });
});
