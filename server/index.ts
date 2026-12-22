import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp, getLanUrls } from './app.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const staticDir = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';

const app = createApp({ staticDir });

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
  const lanUrls = getLanUrls(PORT);
  if (lanUrls.length > 0) {
    console.log('Open on your iPhone (same Wi-Fi):');
    for (const url of lanUrls) {
      console.log(`  ${url}`);
    }
  }
});
