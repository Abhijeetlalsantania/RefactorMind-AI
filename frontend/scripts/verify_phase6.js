import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUTPUT_DIR = path.resolve(__dirname, '../../docs/screenshots');

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function verifyPhase6() {
  console.log('Starting Phase 6 Final E2E Browser Verification...');

  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const pageErrors = [];
  page.on('pageerror', (err) => {
    console.error(`Page error on [${page.url()}]:`, err.message);
    pageErrors.push(err.message);
  });

  try {
    // 1. Landing Page
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase6_landing_verified.png') });
    console.log('Saved: docs/screenshots/phase6_landing_verified.png');

    // 2. Dashboard
    await page.goto('http://127.0.0.1:5173/app', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1200));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase6_dashboard_verified.png') });
    console.log('Saved: docs/screenshots/phase6_dashboard_verified.png');

    // 3. Results Page (Runs)
    await page.goto('http://127.0.0.1:5173/app/runs/latest', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1200));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase6_results_verified.png') });
    console.log('Saved: docs/screenshots/phase6_results_verified.png');

    // 4. Suggestion Review + Sandboxed Validation
    await page.goto('http://127.0.0.1:5173/app/suggestions/latest', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1500));
    const buttons = await page.$$('button');
    for (const b of buttons) {
      const txt = await page.evaluate((el) => el.innerText, b);
      if (txt.includes('Run Sandboxed Validation')) {
        await b.click();
        await new Promise((r) => setTimeout(r, 1200));
        break;
      }
    }
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase6_suggestion_validation.png') });
    console.log('Saved: docs/screenshots/phase6_suggestion_validation.png');

    // 5. Settings Page (Live Gemini status)
    await page.goto('http://127.0.0.1:5173/app/settings', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase6_settings_verified.png') });
    console.log('Saved: docs/screenshots/phase6_settings_verified.png');

    // 6. Audit Trail
    await page.goto('http://127.0.0.1:5173/app/audit', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase6_audit_verified.png') });
    console.log('Saved: docs/screenshots/phase6_audit_verified.png');

    // 7. History Trends
    await page.goto('http://127.0.0.1:5173/app/projects/latest/history', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase6_history_verified.png') });
    console.log('Saved: docs/screenshots/phase6_history_verified.png');

    if (pageErrors.length > 0) {
      console.error('Page errors detected:', pageErrors);
      process.exitCode = 1;
    } else {
      console.log('Phase 6 E2E Verification Passed with ZERO uncaught page errors!');
    }
  } catch (err) {
    console.error('Verification error:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

verifyPhase6();
