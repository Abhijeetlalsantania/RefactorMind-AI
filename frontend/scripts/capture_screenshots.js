import puppeteer from 'puppeteer-core';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUTPUT_DIR = path.resolve(__dirname, '../../docs/screenshots');

const pages = [
  { name: 'landing', path: '/' },
  { name: 'dashboard', path: '/app' },
  { name: 'results', path: '/app/runs/run-101' },
];

const viewports = [
  { width: 375, height: 812, name: '375' },
  { width: 768, height: 1024, name: '768' },
  { width: 1440, height: 900, name: '1440' },
];

const themes = ['dark', 'light'];

async function run() {
  console.log('Launching Edge browser for automated verification...');
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });

  const page = await browser.newPage();

  let count = 0;
  for (const p of pages) {
    for (const v of viewports) {
      for (const t of themes) {
        const url = `http://127.0.0.1:5173${p.path}`;
        await page.setViewport({ width: v.width, height: v.height });
        await page.goto(url, { waitUntil: 'networkidle0', timeout: 15000 });

        // Set theme
        await page.evaluate((theme) => {
          const root = document.documentElement;
          if (theme === 'dark') {
            root.classList.add('dark');
            root.classList.remove('light');
          } else {
            root.classList.remove('dark');
            root.classList.add('light');
          }
        }, t);

        // Brief delay for rendering animations & Monaco to settle
        await new Promise((r) => setTimeout(r, 600));

        const filename = `${p.name}_${t}_${v.name}.png`;
        const filepath = path.join(OUTPUT_DIR, filename);
        await page.screenshot({ path: filepath, fullPage: false });
        count++;
        console.log(`[${count}/18] Saved screenshot: ${filename}`);
      }
    }
  }

  await browser.close();
  console.log('Successfully captured all 18 responsive screenshots!');
}

run().catch((err) => {
  console.error('Error taking screenshots:', err);
  process.exit(1);
});
